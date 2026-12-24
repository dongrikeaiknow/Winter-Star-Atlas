#!/usr/bin/env python3
"""计算、写入与核对冬日星图页面的两枚 SHA-256 指纹。

用法：
    python tools/fingerprint.py            核对全部页面（默认）
    python tools/fingerprint.py --write    重新计算并写回全部页面的 page-meta
    python tools/fingerprint.py --json     输出 JSON（方便脚本读取）

规则：
    file.sha256 = 去掉「页面档案：元数据（page-meta）」整块后的页面核心；
    page.sha256 = 在上面那层的 <body> 里，再去掉全部 <script>、<style>
                  与 HTML 注释，首尾 strip 后的正文。
    两枚都是对 LF 换行、UTF-8 文本取 sha256，写 64 位小写十六进制。
只改版本号、更新日期、日志和指纹自身不会改变被哈希的内容。
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
META_RE = re.compile(
    r'<script\b(?=[^>]*\bid=["\']page-meta["\'])[^>]*>(.*?)</script>',
    re.S | re.I,
)
FILE_RE = re.compile(r'^([ \t]*)"file"[ \t]*:[ \t]*\{[^{}]*\}', re.M)
PAGE_RE = re.compile(r'^([ \t]*)"page"[ \t]*:[ \t]*\{[^{}]*\}', re.M)
SHA_RE = re.compile(r'("sha256"[ \t]*:[ \t]*")([0-9a-fA-F]*)(")')
ARCHIVE_START = (
    "<!-- ============================================================\n"
    "     页面档案：元数据（page-meta）"
)
ARCHIVE_END = "<!-- /页面档案 -->"


class PageError(Exception):
    pass


def normalize(text: str) -> str:
    return text.replace("\r\n", "\n").replace("\r", "\n")


def sha256_text(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def read_page(path: Path) -> str:
    return normalize(path.read_text(encoding="utf-8"))


def archive_bounds(doc: str):
    meta = META_RE.search(doc)
    if not meta:
        raise PageError("找不到 page-meta")
    start = doc.rfind(ARCHIVE_START, 0, meta.start())
    if start < 0:
        raise PageError("找不到页面档案元数据块开始标记")
    end = doc.find(ARCHIVE_END, meta.end())
    if end < 0:
        raise PageError("找不到页面档案元数据块结束标记")
    return meta, start, end + len(ARCHIVE_END)


def core_document(doc: str) -> str:
    """返回参与 file.sha256 的页面核心（LF、已去掉页面档案元数据块）。"""
    _meta, start, end = archive_bounds(doc)
    without_archive = doc[:start] + doc[end:]
    parts = without_archive.split("</body>")
    if len(parts) != 2:
        raise PageError("页面必须恰好有一个 </body>")
    pre, post = parts
    return pre.rstrip() + "\n</body>" + post


def compute_hashes(doc: str) -> tuple[str, str]:
    """返回 (file.sha256, page.sha256)。doc 应已是 LF 换行。"""
    doc = normalize(doc)
    core = core_document(doc)
    file_sha = sha256_text(core)
    body_match = re.search(r"<body\b[^>]*>(.*?)</body>", core, re.S | re.I)
    if not body_match:
        raise PageError("找不到 <body>")
    body = body_match.group(1)
    body = re.sub(r"<script\b[^>]*>.*?</script>", "", body, flags=re.S | re.I)
    body = re.sub(r"<style\b[^>]*>.*?</style>", "", body, flags=re.S | re.I)
    body = re.sub(r"<!--.*?-->", "", body, flags=re.S)
    return file_sha, sha256_text(body.strip())


def read_meta(doc: str) -> dict:
    meta_match = META_RE.search(doc)
    if not meta_match:
        raise PageError("找不到 page-meta")
    try:
        return json.loads(meta_match.group(1))
    except json.JSONDecodeError as exc:
        raise PageError(f"page-meta 不是合法 JSON：{exc}") from exc


def all_pages() -> list[Path]:
    return sorted(p for p in ROOT.rglob("*.html") if ".git" not in p.parts)


def hashes_match(doc: str) -> tuple[bool, dict]:
    file_sha, page_sha = compute_hashes(doc)
    meta = read_meta(doc)
    file = meta.get("file") or {}
    page = meta.get("page") or {}
    ok = file.get("sha256") == file_sha and page.get("sha256") == page_sha
    return ok, {
        "file_sha256": file_sha,
        "page_sha256": page_sha,
        "recorded_file_sha256": file.get("sha256"),
        "recorded_page_sha256": page.get("sha256"),
    }


def rebuild_object(match: re.Match, obj: dict, key: str) -> str:
    """按原字段的风格（单行/多行）重建一个顶层对象。"""
    indent = match.group(1)
    original = match.group(0)
    dumped = json.dumps(obj, ensure_ascii=False, indent=2)
    if "\n" not in original:
        one_line = json.dumps(obj, ensure_ascii=False)
        return f'{indent}"{key}": {{ {one_line[1:-1]} }}'
    lines = dumped.splitlines()
    rebuilt = [f'{indent}"{key}": {{']
    rebuilt.extend(indent + line for line in lines[1:-1])
    rebuilt.append(indent + "}")
    return "\n".join(rebuilt)


def write_hashes(path: Path) -> tuple[str, str]:
    raw = path.read_text(encoding="utf-8")
    newline = "\r\n" if "\r\n" in raw else "\n"
    doc = normalize(raw)
    file_sha, page_sha = compute_hashes(doc)
    meta_match, _start, _end = archive_bounds(doc)
    meta_text = meta_match.group(1)
    meta = json.loads(meta_text)

    file_obj = meta.get("file") or {}
    file_obj.setdefault("name", path.name)
    file_obj["sha256"] = file_sha
    file_match = FILE_RE.search(meta_text)
    if not file_match:
        raise PageError('page-meta 中找不到 "file" 对象')
    new_file = rebuild_object(file_match, file_obj, "file")

    page_match = PAGE_RE.search(meta_text)
    new_page_obj = dict(meta.get("page") or {})
    new_page_obj["sha256"] = page_sha
    if page_match:
        new_page = rebuild_object(page_match, new_page_obj, "page")
        # 先替换 page，再替换 file；位置均重新搜索，避免偏移错位。
        meta_text = PAGE_RE.sub(lambda m: new_page, meta_text, count=1)
        file_match = FILE_RE.search(meta_text)
        if not file_match:
            raise PageError('page-meta 中找不到 "file" 对象')
        new_file = rebuild_object(file_match, file_obj, "file")
        meta_text = FILE_RE.sub(lambda m: new_file, meta_text, count=1)
    else:
        meta_text = FILE_RE.sub(lambda m: new_file, meta_text, count=1)
        file_match = FILE_RE.search(meta_text)
        after = meta_text[file_match.end():]
        comma = re.match(r"[ \t]*,", after)
        if not comma:
            raise PageError('"file" 对象后应紧跟逗号')
        page_style_multi = "\n" in new_file
        indent_match = re.match(r"([ \t]*)", file_match.group(0))
        indent = indent_match.group(1) if indent_match else "  "
        if page_style_multi:
            page_lines = [
                f'{indent}"page": {{',
                f'{indent}  "sha256": {json.dumps(page_sha)}',
                f'{indent}}},'
            ]
            new_page = "\n".join(page_lines)
        else:
            new_page = f'{indent}"page": {{ "sha256": {json.dumps(page_sha)} }},'
        insert_at = file_match.end() + 1  # 逗号之后
        meta_text = meta_text[:insert_at] + "\n" + new_page + meta_text[insert_at:]

    # 用新 meta 文本替换完整脚本内容，保留 JS 标签自身的原始形式。
    full = doc[: meta_match.start(1)] + meta_text + doc[meta_match.end(1):]
    json.loads(meta_text)
    out = full if newline == "\n" else full.replace("\n", "\r\n")
    path.write_bytes(out.encode("utf-8"))
    return file_sha, page_sha


def main() -> int:
    parser = argparse.ArgumentParser(description="冬日星图页面 SHA-256 指纹工具")
    parser.add_argument("--write", action="store_true", help="重新计算并写回 page-meta")
    parser.add_argument("--json", action="store_true", help="以 JSON 输出结果")
    parser.add_argument("paths", nargs="*", help="只处理指定 HTML（默认全部）")
    args = parser.parse_args()
    paths = [Path(p).resolve() for p in args.paths] if args.paths else all_pages()
    rows = []
    failed = False
    for path in paths:
        rel = path.relative_to(ROOT).as_posix()
        try:
            if args.write:
                file_sha, page_sha = write_hashes(path)
                ok = True
            else:
                ok, info = hashes_match(read_page(path))
                file_sha = info["file_sha256"]
                page_sha = info["page_sha256"]
                if not ok:
                    failed = True
        except PageError as exc:
            ok = False
            failed = True
            file_sha = page_sha = ""
            if not args.json:
                print(f"FAIL {rel}: {exc}")
            rows.append({"page": rel, "ok": False, "error": str(exc)})
            continue
        rows.append(
            {
                "page": rel,
                "ok": ok,
                "file_sha256": file_sha,
                "page_sha256": page_sha,
            }
        )
        if not args.json:
            print(f"{'PASS' if ok else 'FAIL'} {rel}  {file_sha[:12]}…  {page_sha[:12]}…")
    if args.json:
        print(json.dumps(rows, ensure_ascii=False, indent=2))
    if not args.write and failed:
        if not args.json:
            print("存在未写入或与当前内容不一致的指纹；改完页面后运行 python tools/fingerprint.py --write。", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
