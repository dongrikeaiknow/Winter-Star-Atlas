# Winter-Star-Atlas

**冬日星图** — 把读过的、想过的，慢慢收好。

这里是一张可以探索的笔记星图，也是一间小小的书房：星图收着来自 flomo 的笔记，读书笔记收着读过的书，输出成果收着写下来的文章，手记收着关于感想、计划和重要日子的记录。《目录（拓展）》暂时寄存在总入口，等以后有合适的位置再搬。

## 打开

- 在线：<https://dongrikeaiknow.github.io/Winter-Star-Atlas/>
- 本地：用浏览器直接打开根目录的 [index.html](./index.html)，无需联网、无需构建。
- 根目录现在是**真正的站点首页**，不再是自动跳转页。星图页仍然可以直接打开：[Winter-Star-Atlas.html](./Winter-Star-Atlas/Winter-Star-Atlas.html)。

## 四个入口

| 入口 | 地址 | 说明 |
| --- | --- | --- |
| 星图 | [Winter-Star-Atlas/Winter-Star-Atlas.html](./Winter-Star-Atlas/Winter-Star-Atlas.html) | 来自 flomo 的 355 条笔记快照，可拖动、缩放、搜索、回顾、查看引用关系；页面外观与全站统一。 |
| 读书笔记 | [reading-notes/index.html](./reading-notes/index.html) | 读书成果。收录《笔记的方法》（G791-BK01）：卡片只放摘要，正文与可视化阅读各自独立成页。 |
| 输出成果 | [outputs/index.html](./outputs/index.html) | 读完书后写下的文章。收录《浅薄：你是互联网的奴隶还是主宰者》与《解忧杂货店》读后感，各有一份原文和一份可视化助读。 |
| 手记 | [journal/index.html](./journal/index.html) | 感想、计划、重要的日子。收录《给10岁的一封信》，同样有原文与可视化助读两种阅读方式。 |

另有一个临时页面：[目录（拓展）](./directory/index.html)。它原本是手记收集箱里的一份大纲，暂时没找到更合适的位置，先挂在总首页；页面可搜索，也可逐层展开 2,392 条记录。

四个入口共享英文文件名与目录命名，但**页面显示文字、文章正文都保持中文**；历史更新日志、维护手册的标题与内容也保留原样。

自 V2.7.0 起，总首页是各功能的统一入口；星图、读书笔记、手记各自是独立页面。V2.8.0 新增第四个入口「输出成果」，并把《目录（拓展）》暂挂在总首页。功能页的顶栏不再放站点品牌和总导航，只保留「返回首页」、反馈与主题开关，避免和页面自己的目录叠在一起。

## 原文与可视化

自 V2.8.0 起，每篇文章都有两份独立页面：

- **原文页**是核心底稿。飞书原文的标题层级、段落、引用与列表保留下来，外面套上统一的暖纸外框、页首、侧边目录与返回入口；原稿开头的一级标题由页面 hero 展示，正文不删改。四篇原文见 [笔记的方法](./reading-notes/articles/notes-method.html)、[浅薄读后感](./outputs/articles/superficial.html)、[解忧杂货店读后感](./outputs/articles/milkbox-replies.html)、[给10岁的一封信](./journal/articles/letter-to-ten.html)。
- **可视化助读页**是从原文提炼的另一种读法，用结构图、对照、工作流与关键句帮助理解，不能替代原文。四份助读与原文一一对应，文件名是 `*.visual.html`。
- 原文页和可视化页可以直接互相切换，不必先回到列表页。主列表只保留**摘要**与「读原文」「可视化阅读」两个入口。以后更新内容时，先改原文，再同步摘要与助读。

## 文件

- [index.html](./index.html) — 站点首页
- [assets/site.css](./assets/site.css) — 全站共用的基础样式：首页、星图、读书笔记、手记的暖纸配色、页头与页脚
- [assets/page-kit.css](./assets/page-kit.css) — 全站页面套件的样式：右下角页面档案入口、档案弹层与反馈表单
- [assets/page-kit.js](./assets/page-kit.js) — 全站页面套件：读取页面的 `page-meta`，生成右下角「页面档案」入口、更新日志弹层与 GitHub Issue 反馈草稿
- [assets/site.js](./assets/site.js) — 主题切换与总首页的移动端导航；主题变化会通知星图画布同步换色
- [assets/theme.js](./assets/theme.js) — 首屏前应用主题，沿用 `nbu-theme`，避免闪白
- [assets/atlas.css](./assets/atlas.css) — 星图页专属的新外观与响应式规则，把星图接到全站暖纸风格上
- [assets/library.css](./assets/library.css) — 原文页、可视化助读、输出成果列表与临时目录的专属样式，沿用全站配色变量
- [assets/library.js](./assets/library.js) — 原文页的侧边目录高亮与移动端目录开关
- [assets/outline.js](./assets/outline.js) — 临时目录页的搜索、层级展开与节点计数
- [Winter-Star-Atlas/Winter-Star-Atlas.html](./Winter-Star-Atlas/Winter-Star-Atlas.html) — 星图独立页面（V2.7.0，内置 355 条笔记快照）
- [Winter-Star-Atlas/changelog.md](./Winter-Star-Atlas/changelog.md) — 版本更新记录（历史文档）
- [Winter-Star-Atlas/maintenance-guide.md](./Winter-Star-Atlas/maintenance-guide.md) — 项目维护交接手册（历史文档）
- [reading-notes/index.html](./reading-notes/index.html) — 读书笔记页
- [journal/index.html](./journal/index.html) — 手记页
- [outputs/index.html](./outputs/index.html) — 输出成果页
- [outputs/articles/](./outputs/articles/) — 两篇读后感的原文与可视化助读
- [directory/index.html](./directory/index.html) — 临时挂在总入口的《目录（拓展）》页面

## 以后怎么加内容、怎么记更新

目前内容直接固化在静态页面里，运行时没有接飞书 API 或数据库，也不需要构建。原文由飞书导出内容整理生成，可视化与卡片摘要都从原文派生。

- 新增一篇文章时，先在对应房间的 `articles/` 下建一份**原文页**（保留原文结构，套用现有文章外壳与页头、目录、切换按钮），再建对应的 `.visual.html` 助读页，两页互链。
- 读书笔记、输出成果、手记的列表页只放卡片摘要和两个入口，不重复粘正文；改内容时以原文页为准，再同步摘要与助读。
- 《目录（拓展）》目前是临时入口，位置确定后再迁移；它和四间房的日志、反馈各自独立。
- 每个页面都内嵌一份 `<script type="application/json" id="page-meta">` 名片；日志不再单列页内栏目，统一从页面右下角固定的「页面档案」入口打开。修改页面后，在该页 `changelog` 数组的最前面追加一条 `{ version, date, title, items }`，并更新同处的 `version` 与 `updated` 即可；不需要改页面正文里的其他内容。
- 四间房的日志彼此独立：总首页记全站级改动，读书笔记、输出成果、手记只记各自房间，星图保留自己从第一版起的完整更新史；临时目录也有自己的页面名片与日志。右下角「页面档案」里的日志读取各页自己的 `page-meta`，不会混在一起。
- 首页入口、各功能页与文章页都使用相对路径，直接打开本地文件或在 GitHub Pages 上访问都能工作。

## 页面档案与反馈

总首页、四间房与临时目录共用同一套页面套件：顶栏都有「反馈」入口，右下角都有固定的「页面档案」按钮。点「页面档案」默认打开更新日志，弹层分为「更新日志」和「反馈」两部分，还可以查看本页名片、文件路径、版本与更新记录。

V2.7.0 之后，各独立功能页的页眉只占一行：左边是「返回首页」，右边是反馈与主题开关（星图还保留分类设置）；原文页和可视化页同样使用这套简洁页首，并把返回列表与原文/助读切换放在文章自己的顶栏里。星图页内自己的目录下滑时会贴到窗口顶部，原来的总导航页眉不再固定在顶部，所以页面上不会同时叠着两条目录。总首页本身仍保留完整导航，作为四个房间的入口。

写好的反馈会提交到本仓库的 Issues，并自动带上页面 ID、版本、文件路径与当前地址，方便定位是哪个页面。更新日志不再单独设页内栏目，也不占导航项：总首页、读书笔记、手记和星图各自的日志，都收在本页右下角的「页面档案」里；位置与交互对齐 `HTML-template` 的页面模块，日志内容仍各记各的。

自 V2.6.0 起，各页面的暖纸配色、宋体标题、细线标签与圆角卡片保持一致；V2.8.0 的原文页、可视化助读与目录页也沿用同一套视觉。星图的宇宙图、每日回顾、认知地图、搜索与孤岛笔记功能保留，并补齐了手机端与夜间模式。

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
