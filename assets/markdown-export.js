/* ============================================================
   冬日星图 · 原文 Markdown 导出
   从当前页面已经渲染好的正文生成 Markdown：
   - 普通原文页：导出正文标签
   - 大计划：导出七章正文与六则附录（不含页面导读和按钮）
   - 大计划的每个部分（每章、每则附录）也可以单独复制、下载
   无第三方依赖，file:// 下也能复制、下载。
   ============================================================ */
(function () {
  'use strict';

  const BLOCK_TAGS = new Set([
    'ADDRESS', 'ARTICLE', 'ASIDE', 'BLOCKQUOTE', 'DD', 'DETAILS', 'DIV', 'DL', 'DT',
    'FIELDSET', 'FIGCAPTION', 'FIGURE', 'FOOTER', 'FORM', 'H1', 'H2', 'H3', 'H4',
    'H5', 'H6', 'HEADER', 'HR', 'LI', 'MAIN', 'NAV', 'OL', 'P', 'PRE', 'SECTION',
    'SUMMARY', 'TABLE', 'UL'
  ]);

  const SKIP_SELECTOR = [
    '.heading-anchor', '.plan-copy', '.plan-mobile-toc', '.plan-toolkit__head',
    '.plan-toolkit__controls', '.plan-end', '[data-markdown-tools]',
    '[data-markdown-part-tools]', '.plan-part-tools', '[data-markdown-skip]', 'button',
    'script', 'style', 'noscript', 'template', 'svg'
  ].join(',');

  function isElement(node) {
    return !!node && node.nodeType === 1;
  }

  function shouldSkip(node) {
    if (!isElement(node)) return false;
    if (node.matches(SKIP_SELECTOR)) return true;
    return node.hidden === true;
  }

  function collapseSpace(text) {
    return text.replace(/\s+/g, ' ');
  }

  // 只处理纯文本节点的 Markdown 特殊字符，不碰已经生成好的 Markdown 标记。
  function escapeText(text) {
    return collapseSpace(text)
      .replace(/\\/g, '\\\\')
      .replace(/([`*_\[\]<~])/g, '\\$1');
  }

  // 段落被硬换行拆成多行时，行首的块级标记也要保护，避免被当成标题、引用或列表。
  function protectBlockStarts(text) {
    return text.split('\n').map(function (line) {
      const match = line.match(/^([ \t]*)([\s\S]*)$/);
      const lead = match[1];
      let rest = match[2];
      if (!rest || rest.charAt(0) === '\\') return line;
      if (rest.charAt(0) === '>') {
        // `>` 不需要后接空格也会被解析成引用块，所以单独保护。
        rest = '\\' + rest;
      } else if (/^(#{1,6}|[-+])(?=\s|$)/.test(rest)) {
        rest = '\\' + rest;
      } else if (/^\d{1,9}(?=[.)]\s)/.test(rest)) {
        rest = rest.replace(/^(\d{1,9})([.)])/, '$1\\$2');
      }
      return lead + rest;
    }).join('\n');
  }

  function inlineCode(text) {
    const value = text.replace(/\s+/g, ' ');
    if (!value) return '';
    const runs = value.match(/`+/g) || [];
    const maxRun = runs.reduce(function (max, run) { return Math.max(max, run.length); }, 0);
    const fence = '`'.repeat(maxRun + 1);
    const needsPad = value.startsWith('`') || value.endsWith('`') ||
      (value.startsWith(' ') && value.endsWith(' ') && value.trim() !== '');
    const pad = needsPad ? ' ' : '';
    return fence + pad + value + pad + fence;
  }

  function fencedCode(pre) {
    const code = pre.querySelector('code') || pre;
    let text = code.textContent.replace(/\r\n?/g, '\n');
    text = text.replace(/^\n+|\n+$/g, '');
    const runs = text.match(/`+/g) || [];
    const maxRun = runs.reduce(function (max, run) { return Math.max(max, run.length); }, 0);
    const fence = '`'.repeat(Math.max(3, maxRun + 1));
    return fence + '\n' + text + '\n' + fence;
  }

  function wrapInline(marker, node) {
    const inner = renderInlineChildren(node);
    const lead = (inner.match(/^\s*/) || [''])[0];
    const trail = (inner.match(/\s*$/) || [''])[0];
    const end = inner.length - trail.length;
    const content = inner.slice(lead.length, Math.max(lead.length, end));
    if (!content) return inner;
    return lead + marker + content + marker + trail;
  }

  function renderInline(node) {
    if (!node) return '';
    if (node.nodeType === 3) return escapeText(node.nodeValue);
    if (node.nodeType !== 1) return '';
    if (shouldSkip(node)) return '';
    const tag = node.tagName;
    switch (tag) {
      case 'BR':
        return '  \n';
      case 'STRONG':
      case 'B':
        return wrapInline('**', node);
      case 'EM':
      case 'I':
        return wrapInline('*', node);
      case 'DEL':
      case 'S':
      case 'STRIKE':
        return wrapInline('~~', node);
      case 'CODE':
        return inlineCode(node.textContent);
      case 'IMG': {
        const alt = escapeText(node.getAttribute('alt') || '');
        const src = node.getAttribute('src') || '';
        return '![' + alt + '](' + src.replace(/\)/g, '%29') + ')';
      }
      case 'A': {
        const inner = renderInlineChildren(node);
        const href = node.getAttribute('href') || '';
        if (!inner || !href || /^javascript:/i.test(href)) return inner;
        const dest = /[\s()]/.test(href) ? '<' + href.replace(/[<>]/g, encodeURIComponent) + '>' : href;
        return '[' + inner + '](' + dest + ')';
      }
      default:
        if (BLOCK_TAGS.has(tag)) return renderBlock(node);
        return renderInlineChildren(node);
    }
  }

  function renderInlineChildren(node) {
    let out = '';
    Array.prototype.forEach.call(node.childNodes || [], function (child) {
      out += renderInline(child);
    });
    return out;
  }

  function cellMarkdown(cell) {
    return renderBlocks(cell)
      .trim()
      .replace(/\r?\n/g, '<br>')
      .replace(/\|/g, '\\|') || ' ';
  }

  function renderTable(table) {
    const rows = Array.prototype.slice.call(table.querySelectorAll('tr'));
    if (!rows.length) return '';
    const matrix = rows.map(function (tr) {
      return Array.prototype.slice.call(tr.children)
        .filter(function (cell) { return cell.tagName === 'TH' || cell.tagName === 'TD'; })
        .map(cellMarkdown);
    }).filter(function (row) { return row.length > 0; });
    if (!matrix.length) return '';
    const width = matrix.reduce(function (max, row) { return Math.max(max, row.length); }, 1);
    const pad = function (row) { return row.concat(Array(Math.max(0, width - row.length)).fill(' ')); };
    const header = pad(matrix[0]);
    const lines = [
      '| ' + header.join(' | ') + ' |',
      '| ' + Array(width).fill('---').join(' | ') + ' |'
    ];
    for (let i = 1; i < matrix.length; i++) {
      lines.push('| ' + pad(matrix[i]).join(' | ') + ' |');
    }
    return lines.join('\n');
  }

  function indentLines(text, indent) {
    return text.split('\n').map(function (line) {
      return line ? indent + line : '';
    }).join('\n');
  }

  function renderListItem(li, marker) {
    const indent = ' '.repeat(marker.length);
    const segments = [];
    let inline = '';
    const flushInline = function () {
      const text = inline.replace(/^\s+|\s+$/g, '');
      inline = '';
      if (text) segments.push({ type: 'inline', value: protectBlockStarts(text) });
    };
    Array.prototype.forEach.call(li.childNodes, function (child) {
      if (child.nodeType === 3) {
        // 行内元素之间的单个空格也可能承载语义；块间缩进会在 flushInline 里被去掉。
        inline += escapeText(child.nodeValue);
        return;
      }
      if (child.nodeType !== 1 || shouldSkip(child)) return;
      const tag = child.tagName;
      if (tag === 'UL' || tag === 'OL') {
        flushInline();
        const nested = renderList(child);
        if (nested) segments.push({ type: 'list', value: nested });
      } else if (tag === 'P') {
        flushInline();
        const text = protectBlockStarts(renderInlineChildren(child).trim());
        if (text) segments.push({ type: 'block', value: text });
      } else if (BLOCK_TAGS.has(tag)) {
        flushInline();
        const text = renderBlock(child).trim();
        if (text) segments.push({ type: 'block', value: text });
      } else {
        inline += renderInline(child);
      }
    });
    flushInline();
    if (!segments.length) return marker.replace(/\s+$/, '');

    const parts = [];
    segments.forEach(function (segment, index) {
      const lines = segment.value.split('\n');
      if (index === 0) {
        if (segment.type === 'list') {
          parts.push(marker.replace(/\s+$/, '') + '\n' + indentLines(segment.value, indent));
        } else {
          parts.push(marker + lines[0]);
          for (let i = 1; i < lines.length; i++) parts.push('\n' + indent + lines[i]);
        }
      } else {
        parts.push((segment.type === 'block' ? '\n\n' : '\n') + indentLines(segment.value, indent));
      }
    });
    return parts.join('');
  }

  function renderList(list) {
    const ordered = list.tagName === 'OL';
    const rawStart = parseInt(list.getAttribute('start') || '1', 10);
    const start = Number.isFinite(rawStart) ? rawStart : 1;
    const items = [];
    let index = 0;
    Array.prototype.forEach.call(list.children, function (child) {
      if (child.tagName !== 'LI' || shouldSkip(child)) return;
      const marker = ordered ? (start + index) + '. ' : '- ';
      index++;
      items.push(renderListItem(child, marker));
    });
    return items.join('\n');
  }

  function renderBlock(node) {
    const tag = node.tagName;
    if (/^H[1-6]$/.test(tag)) {
      const inner = renderInlineChildren(node).replace(/\s+/g, ' ').trim();
      return inner ? '#'.repeat(parseInt(tag.charAt(1), 10)) + ' ' + inner : '';
    }
    switch (tag) {
      case 'P': {
        const inner = renderInlineChildren(node).trim();
        return inner ? protectBlockStarts(inner) : '';
      }
      case 'HR':
        return '---';
      case 'BR':
        return '';
      case 'PRE':
        return fencedCode(node);
      case 'BLOCKQUOTE': {
        const inner = renderBlocks(node);
        if (!inner) return '';
        return inner.split('\n').map(function (line) { return line ? '> ' + line : '>'; }).join('\n');
      }
      case 'TABLE':
        return renderTable(node);
      case 'UL':
      case 'OL':
        return renderList(node);
      default:
        return renderBlocks(node);
    }
  }

  function renderBlocks(nodes) {
    if (isElement(nodes) || nodes.nodeType === 9 || nodes.nodeType === 11) nodes = nodes.childNodes;
    const blocks = [];
    let inline = '';
    const flush = function () {
      const text = inline.replace(/^[ \t\n]+|[ \t\n]+$/g, '');
      inline = '';
      if (text) blocks.push(protectBlockStarts(text));
    };
    Array.prototype.forEach.call(nodes || [], function (node) {
      if (node.nodeType === 3) {
        // 同样保留空白文本：若它只是块间的排版缩进，flush 时会剪掉；
        // 若它位于两个行内元素之间，它就是应在 Markdown 里保留的那个空格。
        inline += escapeText(node.nodeValue);
        return;
      }
      if (node.nodeType !== 1 || shouldSkip(node)) return;
      if (BLOCK_TAGS.has(node.tagName)) {
        flush();
        const text = renderBlock(node).replace(/^\n+|\n+$/g, '');
        if (text) blocks.push(text);
      } else {
        inline += renderInline(node);
      }
    });
    flush();
    return blocks.join('\n\n');
  }

  function cleanInline(el) {
    return renderInlineChildren(el).replace(/\s+/g, ' ').trim();
  }

  function planBlocks() {
    return Array.prototype.slice.call(arguments).map(function (text) {
      return (text || '').replace(/^\n+|\n+$/g, '');
    }).filter(Boolean);
  }

  // 单独一章：只读这一章的标题、dek 与正文，不触碰同页其他章节、hero、目录或工具栏。
  function chapterMarkdown(chapter) {
    const blocks = planBlocks(
      (chapter.querySelector('.plan-chapter__title') ? '## ' + cleanInline(chapter.querySelector('.plan-chapter__title')) : ''),
      (chapter.querySelector('.plan-chapter__dek') ? protectBlockStarts(renderInlineChildren(chapter.querySelector('.plan-chapter__dek')).trim()) : ''),
      (chapter.querySelector('.plan-prose') ? renderBlocks(chapter.querySelector('.plan-prose')) : '')
    );
    return blocks.join('\n\n');
  }

  // 单则附录：即使 <details> 处于折叠状态，也只读这一则的标题、note 与 .plan-prose 全文。
  function appendixMarkdown(appendix) {
    let titleText = '';
    const title = appendix.querySelector('.plan-appendix__title');
    if (title) {
      titleText = cleanInline(title);
    } else {
      // 兜底：没有 __title 时取 <summary> 的文字，但要避开按钮、状态与展开符号。
      const summary = appendix.querySelector('summary');
      if (summary) {
        const clone = summary.cloneNode(true);
        Array.prototype.forEach.call(clone.querySelectorAll(
          '.plan-part-tools, [data-markdown-part-tools], .plan-appendix__toggle, .plan-appendix__num, .plan-appendix__meta, button'
        ), function (node) { node.remove(); });
        titleText = cleanInline(clone);
      }
    }
    const blocks = planBlocks(
      (titleText ? '## ' + titleText : ''),
      (appendix.querySelector('.plan-appendix__note') ? protectBlockStarts(renderInlineChildren(appendix.querySelector('.plan-appendix__note')).trim()) : ''),
      (appendix.querySelector('.plan-prose') ? renderBlocks(appendix.querySelector('.plan-prose')) : '')
    );
    return blocks.join('\n\n');
  }

  function renderPlan(root) {
    const blocks = [];
    Array.prototype.forEach.call(root.querySelectorAll('.plan-chapter'), function (chapter) {
      const text = chapterMarkdown(chapter);
      if (text) blocks.push(text);
    });
    Array.prototype.forEach.call(root.querySelectorAll('.plan-appendix'), function (appendix) {
      const text = appendixMarkdown(appendix);
      if (text) blocks.push(text);
    });
    return blocks.join('\n\n');
  }

  function isPlanPart(part) {
    return isElement(part) &&
      (part.classList.contains('plan-chapter') || part.classList.contains('plan-appendix'));
  }

  // 按部分序列化：返回的 Markdown 以 `## 该部分标题` 开头、以换行结尾。
  function serializePart(part) {
    if (!isPlanPart(part)) return '';
    const body = part.classList.contains('plan-appendix') ? appendixMarkdown(part) : chapterMarkdown(part);
    return body ? body + '\n' : '';
  }

  function titleOf(root) {
    return (root.getAttribute('data-markdown-title') || document.title || '原文').trim();
  }

  function buildMarkdown(root) {
    const title = titleOf(root);
    const kind = root.getAttribute('data-markdown-kind') || 'original';
    const body = kind === 'plan' ? renderPlan(root) : renderBlocks(root);
    return '# ' + title.replace(/[\r\n]+/g, ' ') + '\n\n' + body + '\n';
  }

  function clipboardFallback(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    area.style.top = '0';
    document.body.appendChild(area);
    area.focus();
    area.select();
    area.setSelectionRange(0, area.value.length);
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (error) { ok = false; }
    area.remove();
    return ok;
  }

  async function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        // file:// 或权限被拒时退回到选区复制。
      }
    }
    return clipboardFallback(text);
  }

  function safeFilename(root) {
    let fallback = titleOf(root);
    if (isElement(root) && !root.hasAttribute('data-markdown-title') && !root.hasAttribute('data-markdown-filename')) {
      const titleEl = root.querySelector('.plan-chapter__title, .plan-appendix__title');
      if (titleEl) fallback = cleanInline(titleEl);
    }
    let name = root.getAttribute('data-markdown-filename') || fallback + '.md';
    name = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').replace(/\s+/g, ' ').trim();
    if (!/\.md$/i.test(name)) name += '.md';
    return name || '原文.md';
  }

  function downloadMarkdown(text, filename) {
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    return filename;
  }

  function icon(name) {
    if (name === 'copy') {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2.2"/><path d="M15.5 8.5V6.3a1.8 1.8 0 0 0-1.8-1.8H6.3a1.8 1.8 0 0 0-1.8 1.8v7.4a1.8 1.8 0 0 0 1.8 1.8h2.2"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5v11.5m0 0 4.1-4.1M12 15l-4.1-4.1M4.5 17.2v1.9a1.4 1.4 0 0 0 1.4 1.4h12.2a1.4 1.4 0 0 0 1.4-1.4v-1.9"/></svg>';
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function mountTools(root, container) {
    const customEyebrow = root.getAttribute('data-markdown-eyebrow');
    const hint = root.getAttribute('data-markdown-hint') ||
      '复制 Markdown 全文，或下载为 .md 文件；不想全选？下面每一章、每一则附录也各有「复制 / 下载」。';
    container.innerHTML =
      '<div class="markdown-tools__copy">' +
        '<p class="markdown-tools__eyebrow">' +
          (customEyebrow ? escapeHtml(customEyebrow) :
            'TAKE IT WITH YOU <span aria-hidden="true">/</span> 带走原文') +
        '</p>' +
        '<p class="markdown-tools__hint">' + escapeHtml(hint) + '</p>' +
        '<p class="markdown-tools__status" role="status" aria-live="polite"></p>' +
      '</div>' +
      '<div class="markdown-tools__actions">' +
        '<button class="md-tool md-tool--primary" type="button" data-md-action="copy">' + icon('copy') + '<span>复制 Markdown</span></button>' +
        '<button class="md-tool" type="button" data-md-action="download">' + icon('download') + '<span>下载 .md</span></button>' +
      '</div>';
    const status = container.querySelector('.markdown-tools__status');
    const buttons = Array.prototype.slice.call(container.querySelectorAll('[data-md-action]'));
    let timer = 0;
    const say = function (message, state) {
      clearTimeout(timer);
      status.textContent = message;
      status.dataset.state = state || '';
      if (message) {
        timer = setTimeout(function () {
          status.textContent = '';
          status.dataset.state = '';
        }, 4200);
      }
    };
    buttons.forEach(function (button) {
      button.addEventListener('click', async function () {
        const action = button.getAttribute('data-md-action');
        const label = button.querySelector('span');
        const original = label.textContent;
        try {
          const markdown = buildMarkdown(root);
          if (!markdown.trim()) {
            say('没有找到可导出的内容。', 'error');
            return;
          }
          if (action === 'copy') {
            const ok = await copyText(markdown);
            if (ok) {
              say('已复制 Markdown 全文，可以直接粘贴。', 'success');
              label.textContent = '已复制';
            } else {
              say('复制没有成功，请再点一次，或改用「下载 .md」。', 'error');
            }
          } else {
            const name = downloadMarkdown(markdown, safeFilename(root));
            say('已开始下载「' + name + '」。', 'success');
            label.textContent = '已下载';
          }
          setTimeout(function () { label.textContent = original; }, 1800);
        } catch (error) {
          say('导出没有成功，请刷新页面后再试。', 'error');
        }
      });
    });
  }

  // 为每个部分挂上独立工具条：章节挂在标题区末尾，附录挂在 <summary> 内（折叠时也能复制）。
  function mountPartTools(part) {
    if (!isPlanPart(part) || !part.hasAttribute('data-markdown-part')) return;
    if (part.querySelector('[data-markdown-part-tools]')) return;
    const isAppendix = part.classList.contains('plan-appendix');
    const titleEl = part.querySelector(isAppendix ? '.plan-appendix__title' : '.plan-chapter__title');
    const partTitle = titleEl ? titleEl.textContent.replace(/\s+/g, ' ').trim() : '本部分';
    const safeTitle = escapeHtml(partTitle);
    const tools = document.createElement(isAppendix ? 'span' : 'div');
    tools.className = 'plan-part-tools' + (isAppendix ? ' plan-part-tools--summary' : '');
    tools.setAttribute('data-markdown-part-tools', '');
    tools.setAttribute('role', 'group');
    tools.setAttribute('aria-label', '单独复制或下载：' + partTitle);
    tools.innerHTML =
      (isAppendix ? '' :
        '<span class="plan-part-tools__label" aria-hidden="true">TAKE THIS PART <i>/</i> 单独带走这一部分</span>') +
      '<button class="plan-part-btn plan-part-btn--copy" type="button" data-part-action="copy" aria-label="复制「' + safeTitle + '」的 Markdown" title="复制「' + safeTitle + '」的 Markdown">' +
        icon('copy') + '<span class="plan-part-btn__label">' + (isAppendix ? '复制' : '复制本部分 Markdown') + '</span>' +
      '</button>' +
      '<button class="plan-part-btn" type="button" data-part-action="download" aria-label="下载「' + safeTitle + '」的 Markdown 文件" title="下载「' + safeTitle + '」的 .md 文件">' +
        icon('download') + '<span class="plan-part-btn__label">' + (isAppendix ? '下载 .md' : '下载本部分 .md') + '</span>' +
      '</button>' +
      '<span class="plan-part-tools__status' + (isAppendix ? ' plan-part-tools__status--sr' : '') + '" role="status" aria-live="polite"></span>';

    if (isAppendix) {
      const summary = part.querySelector('summary');
      if (!summary) return;
      const toggle = summary.querySelector('.plan-appendix__toggle');
      if (toggle && toggle.parentNode === summary) {
        summary.insertBefore(tools, toggle);
      } else {
        summary.appendChild(tools);
      }
    } else {
      const head = part.querySelector('.plan-chapter__head');
      if (head) {
        head.appendChild(tools);
      } else {
        part.insertBefore(tools, part.firstChild);
      }
    }

    const status = tools.querySelector('.plan-part-tools__status');
    const buttons = Array.prototype.slice.call(tools.querySelectorAll('[data-part-action]'));
    let statusTimer = 0;
    const say = function (message, state) {
      clearTimeout(statusTimer);
      status.textContent = message;
      status.dataset.state = state || '';
      if (message) {
        statusTimer = setTimeout(function () {
          status.textContent = '';
          status.dataset.state = '';
        }, 5000);
      }
    };
    const flashLabel = function (button, label, base, text, state) {
      button.classList.remove('is-done', 'is-error');
      button.classList.add(state === 'error' ? 'is-error' : 'is-done');
      label.textContent = text;
      clearTimeout(button._mdPartTimer);
      button._mdPartTimer = setTimeout(function () {
        button.classList.remove('is-done', 'is-error');
        label.textContent = base;
      }, 2000);
    };
    buttons.forEach(function (button) {
      button.addEventListener('click', async function (event) {
        // 附录工具在 <summary> 里：点击/键盘激活按钮都不应展开或折叠附录。
        event.preventDefault();
        event.stopPropagation();
        const action = button.getAttribute('data-part-action');
        const label = button.querySelector('.plan-part-btn__label');
        const base = label.getAttribute('data-part-base') || label.textContent;
        label.setAttribute('data-part-base', base);
        try {
          const markdown = serializePart(part);
          if (!markdown.trim()) {
            say('没有找到可导出的内容。', 'error');
            flashLabel(button, label, base, '无内容', 'error');
            return;
          }
          if (action === 'copy') {
            const ok = await copyText(markdown);
            if (ok) {
              say('已复制「' + partTitle + '」的 Markdown，可以直接粘贴。', 'success');
              flashLabel(button, label, base, '已复制', 'success');
            } else {
              say('复制「' + partTitle + '」没有成功，请再点一次，或改用「下载 .md」。', 'error');
              flashLabel(button, label, base, '复制失败', 'error');
            }
          } else {
            const name = downloadMarkdown(markdown, safeFilename(part));
            say('已开始下载「' + name + '」。', 'success');
            flashLabel(button, label, base, '已下载', 'success');
          }
        } catch (error) {
          say('导出没有成功，请刷新页面后再试。', 'error');
          flashLabel(button, label, base, '导出失败', 'error');
        }
      });
    });
  }

  function initialize() {
    const roots = Array.prototype.slice.call(document.querySelectorAll('[data-markdown-root]'));
    roots.forEach(function (root) {
      const key = root.getAttribute('data-markdown-root') || 'original';
      const tools = Array.prototype.slice.call(document.querySelectorAll('[data-markdown-tools]'))
        .find(function (el) { return el.getAttribute('data-markdown-for') === key; });
      if (tools) mountTools(root, tools);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-markdown-part]'), mountPartTools);
  }

  window.MarkdownExport = {
    serialize: function (root) { return buildMarkdown(root || document.querySelector('[data-markdown-root]')); },
    serializePart: serializePart,
    initialize: initialize
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
  } else {
    initialize();
  }
})();
