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
| 星图 | [Winter-Star-Atlas/Winter-Star-Atlas.html](./Winter-Star-Atlas/Winter-Star-Atlas.html) | 来自 flomo 的 355 条笔记快照，可拖动、缩放、搜索、回顾、查看引用关系；页面外观与全站统一。 |
| 读书笔记 | [reading-notes/index.html](./reading-notes/index.html) | 读书成果。当前第一张书目卡是《笔记的方法》（G791-BK01），详细笔记整理中。 |
| 手记 | [journal/index.html](./journal/index.html) | 感想、计划、重要的日记。当前为《给10岁的一封信》预留了位置，正文尚未收录。 |

四个入口共享英文文件名与目录命名，但**页面显示文字、文章正文都保持中文**；历史更新日志、维护手册的标题与内容也保留原样。

自 V2.7.0 起，总首页是三个功能的统一入口；星图、读书笔记、手记各自是独立页面。三个功能页的顶栏不再放站点品牌和四页总导航，只保留「返回首页」、反馈与主题开关，避免和页面自己的目录叠在一起。

## 文件

- [index.html](./index.html) — 站点首页
- [assets/site.css](./assets/site.css) — 全站共用的基础样式：首页、星图、读书笔记、手记的暖纸配色、页头与页脚
- [assets/page-kit.css](./assets/page-kit.css) — 全站页面套件的样式：右下角页面档案入口、档案弹层与反馈表单
- [assets/page-kit.js](./assets/page-kit.js) — 全站页面套件：读取页面的 `page-meta`，生成右下角「页面档案」入口、更新日志弹层与 GitHub Issue 反馈草稿
- [assets/site.js](./assets/site.js) — 主题切换与总首页的移动端导航；主题变化会通知星图画布同步换色
- [assets/theme.js](./assets/theme.js) — 首屏前应用主题，沿用 `nbu-theme`，避免闪白
- [assets/atlas.css](./assets/atlas.css) — 星图页专属的新外观与响应式规则，把星图接到全站暖纸风格上
- [Winter-Star-Atlas/Winter-Star-Atlas.html](./Winter-Star-Atlas/Winter-Star-Atlas.html) — 星图独立页面（V2.7.0，内置 355 条笔记快照）
- [Winter-Star-Atlas/changelog.md](./Winter-Star-Atlas/changelog.md) — 版本更新记录（历史文档）
- [Winter-Star-Atlas/maintenance-guide.md](./Winter-Star-Atlas/maintenance-guide.md) — 项目维护交接手册（历史文档）
- [reading-notes/index.html](./reading-notes/index.html) — 读书笔记页
- [journal/index.html](./journal/index.html) — 手记页

## 以后怎么加内容、怎么记更新

目前内容直接写在页面里，没有接飞书或数据库，也不需要构建。

- 读书笔记：在 [reading-notes/index.html](./reading-notes/index.html) 里继续添加 `.book-card` 书目块；有正文后再把整理好的笔记放进来。
- 手记：在 [journal/index.html](./journal/index.html) 里继续添加 `.letter-card` 手记卡片；《给10岁的一封信》目前只是占位卡，收到正文后再替换。
- 每个页面都内嵌一份 `<script type="application/json" id="page-meta">` 名片；日志不再单列页内栏目，统一从页面右下角固定的「页面档案」入口打开。修改页面后，在该页 `changelog` 数组的最前面追加一条 `{ version, date, title, items }`，并更新同处的 `version` 与 `updated` 即可；不需要改页面正文里的其他内容。
- 四份日志彼此独立：总首页记全站级改动，读书笔记只记读书页，手记只记手记页，星图保留自己从第一版起的完整更新史。右下角「页面档案」里的日志读取各页自己的 `page-meta`，不会混在一起。
- 首页入口与三个页面都使用相对路径，直接打开本地文件或在 GitHub Pages 上访问都能工作。

## 页面档案与反馈

四个页面共用同一套页面套件：顶栏都有「反馈」入口，右下角都有固定的「页面档案」按钮。点「页面档案」默认打开更新日志，弹层分为「更新日志」和「反馈」两部分，还可以查看本页名片、文件路径、版本与更新记录。

V2.7.0 之后，星图、读书笔记、手记的独立页眉只占一行：左边是「返回首页」，右边是反馈与主题开关（星图还保留分类设置）。星图页内自己的目录下滑时会贴到窗口顶部，原来的总导航页眉不再固定在顶部，所以页面上不会同时叠着两条目录。总首页本身仍保留完整导航，作为三个房间的入口。

写好的反馈会提交到本仓库的 Issues，并自动带上页面 ID、版本、文件路径与当前地址，方便定位是哪个页面。更新日志不再单独设页内栏目，也不占导航项：总首页、读书笔记、手记和星图各自的日志，都收在本页右下角的「页面档案」里；位置与交互对齐 `HTML-template` 的页面模块，日志内容仍各记各的。

自 V2.6.0 起，四个页面的暖纸配色、宋体标题、细线标签与圆角卡片保持一致；星图的宇宙图、每日回顾、认知地图、搜索与孤岛笔记功能保留，并补齐了手机端与夜间模式。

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

页面打开不需要构建。V2.6.0 重新排版了星图页面：暖纸底色、页头页脚、字体与卡片外观由 `assets/site.css` 和 `assets/atlas.css` 控制，旧版 Tailwind 编译样式不再作为星图主样式；图谱、搜索、页内交互仍由页面内嵌脚本驱动。新增页面结构或改样式时直接改这几个手写 CSS 即可。页面内仍保留少量旧版工具 class 与图标规则，新增图标可在页面的 `atl-icons` 段按相同 mask 规则追加。

全站通用样式与星图专属样式分开维护：`assets/site.css` 管四页共同的基础样式，`assets/atlas.css` 只管星图页的布局与组件，`assets/page-kit.css` 管档案弹层与日志。

## 更名与目录说明

项目自 V2.4.1（2026-12-23）起定名为「冬日星图」/ Winter-Star-Atlas，原名「冬日可爱的笔记宇宙」。

V2.5.0（2026-12-24）只调整站点结构与目录/文件名：

- 项目目录：`冬日星图/` → `Winter-Star-Atlas/`
- 星图页面：`冬日星图.html` → `Winter-Star-Atlas.html`
- 更新记录：`更新概要.md` → `changelog.md`
- 维护手册：`维护手册.md` → `maintenance-guide.md`
- 新增英文命名目录 `assets/`、`reading-notes/`、`journal/`

页面上的「冬日星图」「宇宙图」等显示名称、旧版本日志里出现的历史文件名，以及全部笔记内容都没有改动。
