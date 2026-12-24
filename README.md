# Winter-Star-Atlas

**冬日星图** — 把读过的、想过的，慢慢收好。

这里是一张可以探索的笔记星图，也是一间小小的书房：星图收着来自 flomo 的笔记，读书笔记收着读过的书，手记收着关于感想、计划和重要日子的记录。

## 打开

- 在线：<https://dongrikeaiknow.github.io/Winter-Star-Atlas/>
- 本地：用浏览器直接打开根目录的 [index.html](./index.html)，无需联网、无需构建。
- 根目录现在是**真正的站点首页**，不再是自动跳转页。星图页仍然可以直接打开：[Winter-Star-Atlas.html](./Winter-Star-Atlas/Winter-Star-Atlas.html)。

## 三个入口

| 入口 | 地址 | 说明 |
| --- | --- | --- |
| 星图 | [Winter-Star-Atlas/Winter-Star-Atlas.html](./Winter-Star-Atlas/Winter-Star-Atlas.html) | 来自 flomo 的 355 条笔记快照，可拖动、缩放、搜索、回顾、查看引用关系。 |
| 读书笔记 | [reading-notes/index.html](./reading-notes/index.html) | 读书成果。当前第一张书目卡是《笔记的方法》（G791-BK01），详细笔记整理中。 |
| 手记 | [journal/index.html](./journal/index.html) | 感想、计划、重要的日记。当前为《给10岁的一封信》预留了位置，正文尚未收录。 |

三个页面共享文件名与目录命名（英文），但**页面显示文字、文章正文都保持中文**；历史更新日志、维护手册的标题与内容也保留原样。

## 文件

- [index.html](./index.html) — 站点首页
- [assets/site.css](./assets/site.css) — 站点首页、读书笔记、手记共用的样式
- [assets/site.js](./assets/site.js) — 主题切换与移动端导航
- [assets/theme.js](./assets/theme.js) — 首屏前应用主题，沿用 `nbu-theme`，避免闪白
- [Winter-Star-Atlas/Winter-Star-Atlas.html](./Winter-Star-Atlas/Winter-Star-Atlas.html) — 星图主页面（V2.5.0，内置 355 条笔记快照）
- [Winter-Star-Atlas/changelog.md](./Winter-Star-Atlas/changelog.md) — 版本更新记录（历史文档）
- [Winter-Star-Atlas/maintenance-guide.md](./Winter-Star-Atlas/maintenance-guide.md) — 项目维护交接手册（历史文档）
- [reading-notes/index.html](./reading-notes/index.html) — 读书笔记页
- [journal/index.html](./journal/index.html) — 手记页

## 以后怎么加内容

目前内容直接写在页面里，没有接飞书或数据库，也不需要构建。

- 读书笔记：在 [reading-notes/index.html](./reading-notes/index.html) 里继续添加 `.book-card` 书目块；有正文后再把整理好的笔记放进来。
- 手记：在 [journal/index.html](./journal/index.html) 里继续添加 `.letter-card` 手记卡片；《给10岁的一封信》目前只是占位卡，收到正文后再替换。
- 首页入口与三个页面都使用相对路径，直接打开本地文件或在 GitHub Pages 上访问都能工作。

## 页面档案与反馈

星图页面右下角有「页面档案」，可以查看本页名片、文件指纹和改版日志；顶栏的主题按钮旁也有「反馈」入口。写好的反馈会提交到本仓库的 Issues，并自动带上文件名、仓库路径、页面 ID、版本与 SHA-256。

自 V2.4.3 起，星图主页面不再单独设置「更新日志」区块或导航项；从第一版到现在的全部更新记录都统一收在右下角「页面档案 → 改版日志」中。站点 V2.5.0 的改动也已记入这份日志。

## 性能说明（V2.4.4）

针对 issue #3「有的时候加载不快」，星图页面去掉了运行时的外链依赖：

- Tailwind 工具类预先编译进页面的 `<style id="tw-compiled">`，不再加载 `cdn.tailwindcss.com`，也不再在浏览器里实时编译样式。
- 图标改为内联 SVG 遮罩（`<style id="atl-icons">`），不再加载 cdnjs 的 FontAwesome CSS 与字体文件。
- 页面运行时没有第三方资源请求；笔记数据仍内嵌在 HTML 中，所以只打开本地文件也不需要联网。

本机 Edge 无头模式基准（同一台机器、同一套无头参数，页面 load 后约 4 秒采样）：

| 指标 | V2.4.3 | V2.4.4 |
| --- | --- | --- |
| 首次内容绘制（FCP） | 1836 ms | 320 ms |
| DOMContentLoaded | 2427 ms | 766 ms |
| load 事件 | 2779 ms | 799 ms |
| 长任务总时长 | 1410 ms | 439 ms |

绝对数值会随机器与网络波动，以上仅用于同一环境的对比。

### 以后改样式怎么重新生成

页面打开不需要构建，但**新增或修改星图页面的 Tailwind class 后必须重新生成 `tw-compiled`**，否则新 class 不会生效。当前 CSS 由 Tailwind CSS v3.4.17 编译，配置为 `darkMode: ['selector', '[data-theme="dark"]']`；扫描前要排除 `<script id="nbu-data">` 的整行 JSON（避免把笔记正文当作 class 扫描），生成后压缩并整体替换 `<style id="tw-compiled">` 内容。该 style 需保持在自定义 `<style>` 之后，以维持原有的层叠顺序。新增图标时，在 `<style id="atl-icons">` 中按相同的 mask 规则追加即可。

站点首页、读书笔记页和手记页的样式在 `assets/site.css`，是独立手写 CSS，不需要 Tailwind 构建。

## 更名与目录说明

项目自 V2.4.1（2026-12-23）起定名为「冬日星图」/ Winter-Star-Atlas，原名「冬日可爱的笔记宇宙」。

V2.5.0（2026-12-24）只调整站点结构与目录/文件名：

- 项目目录：`冬日星图/` → `Winter-Star-Atlas/`
- 星图页面：`冬日星图.html` → `Winter-Star-Atlas.html`
- 更新记录：`更新概要.md` → `changelog.md`
- 维护手册：`维护手册.md` → `maintenance-guide.md`
- 新增英文命名目录 `assets/`、`reading-notes/`、`journal/`

页面上的「冬日星图」「宇宙图」等显示名称、旧版本日志里出现的历史文件名，以及全部笔记内容都没有改动。
