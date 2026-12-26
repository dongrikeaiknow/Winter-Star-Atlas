# Winter-Star-Atlas

**冬日星图** — 把读过的、想过的，慢慢收好。

这里是一张可以探索的笔记星图，也是一间小小的书房：星图收着来自 flomo 的笔记，读书笔记收着读过的书，输出成果收着写下来的文章，手记按「计划、感想、日记」收着想做的事、此刻的想法和寻常的日子。《目录（拓展）》暂时寄存在总入口，等以后有合适的位置再搬。

## 打开

- 在线：<https://dongrikeaiknow.github.io/Winter-Star-Atlas/>
- 本地：用浏览器直接打开根目录的 [index.html](./index.html)，无需联网、无需构建。
- 根目录现在是**真正的站点首页**，不再是自动跳转页。星图页仍然可以直接打开：[Winter-Star-Atlas.html](./Winter-Star-Atlas/Winter-Star-Atlas.html)。

## 四个入口

| 入口 | 地址 | 说明 |
| --- | --- | --- |
| 星图 | [Winter-Star-Atlas/Winter-Star-Atlas.html](./Winter-Star-Atlas/Winter-Star-Atlas.html) | 来自 flomo 的 83 条笔记快照（数据至 2026-08-30），可拖动、缩放、搜索、回顾、查看引用关系；页面外观与全站统一。 |
| 读书笔记 | [reading-notes/index.html](./reading-notes/index.html) | 读书成果。收录《笔记的方法》（G791-BK01）：卡片只放摘要，正文与可视化阅读各自独立成页。 |
| 输出成果 | [outputs/index.html](./outputs/index.html) | 读完书后写下的文章。收录《浅薄：你是互联网的奴隶还是主宰者》与《解忧杂货店》读后感，各有一份原文和一份可视化助读。 |
| 手记 | [journal/index.html](./journal/index.html) | 计划、感想、日记三栏。计划栏上线《知识管理系统 · 大计划》，有原文与可视化助读；感想栏收录《给10岁的一封信》，有原文与可视化助读；日记栏暂时留白。 |

另有一个临时页面：[目录（拓展）](./directory/index.html)。它原本是手记收集箱里的一份大纲，暂时没找到更合适的位置，先挂在总首页；页面可搜索，也可逐层展开 2,392 条记录。

四个入口共享英文文件名与目录命名，但**页面显示文字、文章正文都保持中文**；历史更新日志、维护手册的标题与内容也保留原样。

自 V2.7.0 起，总首页是各功能的统一入口；星图、读书笔记、手记各自是独立页面。V2.8.0 新增第四个入口「输出成果」，并把《目录（拓展）》暂挂在总首页。功能页的顶栏不再放站点品牌和总导航，只保留「返回首页」、反馈与主题开关，避免和页面自己的目录叠在一起。

## 原文与可视化

自 V2.8.0 起，每篇文章都有两份独立页面：

- **原文页**是核心底稿。飞书原文的标题层级、段落、引用与列表保留下来，外面套上统一的暖纸外框、页首、侧边目录与返回入口；原稿开头的一级标题由页面 hero 展示，正文不删改。四篇原文见 [笔记的方法](./reading-notes/articles/notes-method.html)、[浅薄读后感](./outputs/articles/superficial.html)、[解忧杂货店读后感](./outputs/articles/milkbox-replies.html)、[给10岁的一封信](./journal/articles/letter-to-ten.html)。
- **可视化助读页**是从原文提炼的另一种读法，用结构图、对照、工作流与关键句帮助理解，不能替代原文。五份助读与原文一一对应，文件名是 `*.visual.html`；其中《知识管理系统 · 大计划》的助读是一张「知识星图」，见 [knowledge-system.visual.html](./journal/plans/knowledge-system.visual.html)。
- 原文页和可视化页可以直接互相切换，不必先回到列表页。主列表只保留**摘要**与「读原文」「可视化阅读」两个入口。以后更新内容时，先改原文，再同步摘要与助读。
- 手记的**计划栏**同样采用「原文 + 可视化」：[knowledge-system.html](./journal/plans/knowledge-system.html) 保留完整原文（六色标注、批注符号、快速启动、七章正文、右侧目录与六则折叠附录），[knowledge-system.visual.html](./journal/plans/knowledge-system.visual.html) 是从原文提炼的可视化总览，两页顶部可直接互切；计划卡片保留「打开大计划」，另加「可视化总览」入口。

### 带走原文：复制与下载 Markdown

四篇原文页和《知识管理系统 · 大计划》都在正文前放了「复制 Markdown」「下载 .md」。其中大计划的每章、每则附录还各自带「复制本部分」「下载本部分 .md」。Markdown 从当前页面已经渲染的原文生成，不是另存一份新的底稿：

- 复制整份会把完整 Markdown 写入剪贴板；整份下载会以中文文件名保存为 UTF-8 的 `.md` 文件，本地直接用记事本或其他编辑器打开即可。
- 导出保留标题层级、段落、强调、列表、引用、代码块与表格；大计划导出七章正文与六则附录，页面专属的按钮、目录、标签和导读不会混进去。
- 大计划的七章与六则附录是独立导出单元：每章、每则附录的「复制本部分」「下载本部分 .md」只导出该部分的标题、导语（附录为说明）与完整正文，不含其他章节、hero、目录、按钮或提示；折叠着的附录也能直接导出。每部分有各自的 `data-markdown-part` 与 `data-markdown-filename`，文件名形如 `知识管理系统-第一部分-笔记系统.md`，Windows 非法字符会被清理。复制成功或失败会在页面内播报，并给出按钮反馈。
- 原文页开头的书名由页面 hero 展示，导出的 Markdown 会补回为一级标题；原稿里的字面 `>` 或列表标记会转义，避免被 Markdown 误当成引用或列表。
- 导出逻辑在 [assets/markdown-export.js](./assets/markdown-export.js)，样式在 [assets/markdown-export.css](./assets/markdown-export.css)。原文页仍只需给正文根节点加 `data-markdown-root`、正文类型与标题，并在正文前放带 `data-markdown-tools` 的空容器、引入这两个文件即可；大计划则由脚本自动挂载整份与按部分的导出条，`window.MarkdownExport.serialize(root)` 与 `window.MarkdownExport.serializePart(part)` 分别返回整份与单个部分的 Markdown。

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
- [assets/plan.css](./assets/plan.css) — 大计划页的暖纸版式、六色卡、双栏阅读、附录折叠与响应式样式
- [assets/plan.js](./assets/plan.js) — 大计划页的阅读进度、章节目录高亮、附录展开与代码复制
- [assets/knowledge-map.css](./assets/knowledge-map.css) — 大计划可视化助读页的星图、链路、六色速查与原文地图样式
- [assets/markdown-export.css](./assets/markdown-export.css) — 原文页与计划页的 Markdown 导出条样式
- [assets/markdown-export.js](./assets/markdown-export.js) — 从渲染后的原文生成 Markdown，提供复制、下载与提示反馈；无第三方依赖
- [assets/outline.js](./assets/outline.js) — 临时目录页的搜索、层级展开与节点计数
- [Winter-Star-Atlas/Winter-Star-Atlas.html](./Winter-Star-Atlas/Winter-Star-Atlas.html) — 星图入口薄壳（V2.11.0，约 74 KB）；应用逻辑与 83 条笔记索引在 [assets/atlas-app.js](./assets/atlas-app.js)，完整正文在首屏后由 [assets/atlas-notes.js](./assets/atlas-notes.js) 按需载入
- [tools/fingerprint.py](./tools/fingerprint.py) — 两枚 SHA-256 指纹的计算、写回与校验工具（只用 Python 标准库）
- [Winter-Star-Atlas/changelog.md](./Winter-Star-Atlas/changelog.md) — 版本更新记录（历史文档）
- [Winter-Star-Atlas/maintenance-guide.md](./Winter-Star-Atlas/maintenance-guide.md) — 项目维护交接手册（历史文档）
- [reading-notes/index.html](./reading-notes/index.html) — 读书笔记页
- [journal/index.html](./journal/index.html) — 手记页
- [journal/plans/knowledge-system.html](./journal/plans/knowledge-system.html) — 手记「计划」栏的第一份大计划（完整原文）
- [journal/plans/knowledge-system.visual.html](./journal/plans/knowledge-system.visual.html) — 《知识管理系统 · 大计划》的可视化助读页
- [outputs/index.html](./outputs/index.html) — 输出成果页
- [outputs/articles/](./outputs/articles/) — 两篇读后感的原文与可视化助读
- [directory/index.html](./directory/index.html) — 临时挂在总入口的《目录（拓展）》页面

## 以后怎么加内容、怎么记更新

目前内容直接固化在静态页面里，运行时没有接飞书 API 或数据库，也不需要构建。原文由飞书导出内容整理生成，可视化与卡片摘要都从原文派生。

- 新增一篇文章时，先在对应房间的 `articles/` 下建一份**原文页**（保留原文结构，套用现有文章外壳与页头、目录、切换按钮），再建对应的 `.visual.html` 助读页，两页互链。
- 读书笔记、输出成果、手记的列表页只放卡片摘要和两个入口，不重复粘正文；改内容时以原文页为准，再同步摘要与助读。
- 手记目前分「计划」「感想」「日记」三栏：想法和长文章继续放在感想栏（原文 + 可视化）；计划和新的大计划放在计划栏（原文 + 可视化两页）；日记以后直接加在手记的日记栏。大计划源码稿较长，维护时先改计划页原文，再同步可视化助读、章节计数与卡片摘要。
- 原文页与计划页的「复制 Markdown / 下载 .md」是从页面正文实时生成的；计划页还支持按章、按附录导出。改完正文后不用另存或维护 `.md` 文件，刷新页面即可导出新内容。
- 《目录（拓展）》目前是临时入口，位置确定后再迁移；它和四间房的日志、反馈各自独立。
- 每个页面都内嵌一份 `<script type="application/json" id="page-meta">` 名片，整块被「页面档案：元数据（page-meta）」注释包住；日志不再单列页内栏目，统一从页面右下角固定的「页面档案」入口打开。修改页面后，在该页 `changelog` 数组的最前面追加一条 `{ version, date, title, items }`，并更新同处的 `version` 与 `updated`。只改日志、版本号、仓库登记或指纹本身时，两枚 SHA-256 不会变，不必重算；只要动了正文、排版或其他可见/被引用内容，就跑下面的指纹工具。
- 四间房的日志彼此独立：总首页记全站级改动，读书笔记、输出成果、手记只记各自房间，星图保留自己从第一版起的完整更新史；临时目录也有自己的页面名片与日志。右下角「页面档案」里的日志读取各页自己的 `page-meta`，不会混在一起。
- 首页入口、各功能页与文章页都使用相对路径，直接打开本地文件或在 GitHub Pages 上访问都能工作。

## 页面档案与反馈

总首页、四间房与临时目录共用同一套页面套件：顶栏都有「反馈」入口，右下角都有固定的「页面档案」按钮。点「页面档案」默认打开更新日志，弹层分为「更新日志」和「反馈」两部分，还可以查看本页名片、文件路径、版本与更新记录。

V2.7.0 之后，各独立功能页的页眉只占一行：左边是「返回首页」，右边是反馈与主题开关（星图还保留分类设置）；原文页和可视化页同样使用这套简洁页首，并把返回列表与原文/助读切换放在文章自己的顶栏里。星图页内自己的目录下滑时会贴到窗口顶部，原来的总导航页眉不再固定在顶部，所以页面上不会同时叠着两条目录。总首页本身仍保留完整导航，作为四个房间的入口。

写好的反馈会提交到本仓库的 Issues，并自动带上页面 ID、版本、文件路径、两枚 SHA-256 与当前地址，方便定位是哪个页面。更新日志不再单独设页内栏目，也不占导航项：总首页、读书笔记、手记和星图各自的日志，都收在本页右下角的「页面档案」里；位置与交互对齐 `HTML-template` 的页面模块，日志内容仍各记各的。

## 页面指纹（SHA-256）

本次改版起，全部 15 个页面都按 `HTML-template` 的发布模块规则带上了两枚指纹，写在页面 `page-meta` 的 `file.sha256` 与 `page.sha256`：

- **文件 SHA-256**：把「页面档案：元数据（page-meta）」从开标记到闭合标记整块拿掉，再把 `</body>` 前的空白收紧为一个换行，对剩下的整页 HTML 取 SHA-256。
- **页面内容 SHA-256**：在上面那层的 `<body>` 里再去掉全部 `<script>`、`<style>` 与 HTML 注释，按首尾裁剪后的正文取 SHA-256。脚本外链标签本身不进入正文指纹。
- 两枚都先统一为 LF 换行、UTF-8 文本，写入 64 位小写十六进制，不带前缀。去掉的元数据块只包含这一页的版本、日志、仓库登记与两枚指纹，所以写回指纹不会改变被哈希的内容。
- 右下角「页面档案」的日志上方直接显示这两枚指纹，可分别复制，也可点「复制引用」一次复制标题、版本、文件路径与两枚 SHA-256。档案块放在独立的 HTML 注释里，页面正文与交互都不变。

维护时在仓库根目录运行（不需要安装依赖）：

```powershell
python tools/fingerprint.py           # 核对全部页面，不一致会列出 FAIL
python tools/fingerprint.py --write   # 改完页面后重新计算并写回
```

不要手工改哈希，也不要删掉页面档案块的注释标记；否则工具会指出缺标记或指纹不一致。模板里的独立规则见 `HTML-template` 仓库的 `RULES.md`。

自 V2.6.0 起，各页面的暖纸配色、宋体标题、细线标签与圆角卡片保持一致；V2.8.0 的原文页、可视化助读与目录页也沿用同一套视觉。星图的宇宙图、每日回顾、认知地图、搜索与孤岛笔记功能保留，并补齐了手机端与夜间模式。

## 最新数据（V2.11.0）

2026-12-25 用最新一次 flomo 导出重灌内置快照：

- 内置 **83 条笔记、45 条引用连接、35 条同主题串珠、24 个主题星团、17 座孤岛**，覆盖 2026-05-16 至 2026-08-30。不是旧数据里删掉 272 条再硬塞新数据，而是整份快照同步为本次导出：旧快照里已不在本次导出中的笔记与失效连接一并清理。
- 宇宙图按新数据重新布局并预置坐标；认知地图重新生成 7 座山峰：笔记的方法、认知逻辑、灵感问答、夜读成长、索引工具、灵光碎片、食品科学。
- 重修了「从 flomo 导出更新」的解析：过去带 data-tags 属性的 memo 块会解析不全，现在这份导出可以直接触发导入，得到同样的 83 条。
- 当前 `assets/atlas-app.js` 约 221 KB（索引与逻辑，索引 83 条），`assets/atlas-notes.js` 约 52 KB。V2.9.0 拆包后的架构没有变，只是包袱轻了：正文包从约 385 KB 降到 52 KB，应用脚本里的索引也从 355 条缩到 83 条，以后再加笔记也沿用同一加载方式。

## 性能说明

### V2.9.0：拆分数据与按需绘制（当时内置 355 条）

> 以下数字是 V2.9.0 当时的 355 条数据与实测结果，保留作历史对照；当前 83 条数据见上一节。

issue #3 的进一步处理。之前虽然去掉了外链，但每次打开星图仍要一次性下载并解析整个 2.44 MB 的 HTML，里面 2.23 MB 都是 355 条笔记的全文；同时力导向图、认知地图和绘制循环会在后台持续重画，旧内容占用了首屏的解析与主线程时间。

现在的结构：

- **入口薄壳**：`Winter-Star-Atlas/Winter-Star-Atlas.html` 只保留页面骨架、样式引用与元数据，约 71 KB（gzip 约 22 KB）。
- **索引与交互外置**：`assets/atlas-app.js`（约 296 KB，gzip 约 116 KB）装索引、短摘要和全部星图逻辑，使用 `defer` 加载；首屏不必解析 2.2 MB 的正文。
- **正文按需载入**：`assets/atlas-notes.js`（约 385 KB，gzip 约 270 KB）在首屏之后单独载入。在此之前，搜索先用摘要，点开长笔记先显示一句「原文载入中」，载入后自动补上；355 条正文都已打包在本地，离线打开也不会丢内容。
- **按需绘制**：`draw()` 不再自己排队空转，力导向图在拖拽、点击、缩放后唤醒，稳定即停；时间轴暂停、认知地图空闲时同样停止 rAF。图谱初始坐标已预置，不再在启动时跑多轮预热计算。
- 各项功能与数据保持：宇宙图、每日回顾、认知地图、搜索、孤岛笔记、主题切换、分类配色、页面档案、反馈和 flomo 导入都在；导入到本地的数据仍优先于内置快照。355 条正文与标题已逐条比对，无丢失。

首次传输的压缩体积从约 460 KB 降到约 160 KB（约为原来的三分之一），全文另在首屏后载入；总流量最终仍会包含 270 KB 的正文包。这说明它主要省的是**首屏加载、解析和主线程时间**，不是把正文变没了。

本机无头 Edge 对比（同一台机器、同一套无头参数、每次新开临时用户资料且禁用缓存、正式测量前先丢弃一次预热、CPU 1× / 4× 各 5 轮并交替测试前后版本；通过 `file://` 打开，因此**不含 GitHub Pages 的网络传输耗时**）：

| 指标（中位数） | 1× 改前 | 1× 改后 | 4× 改前 | 4× 改后 |
| --- | ---: | ---: | ---: | ---: |
| DOMContentLoaded | 456 ms | 124 ms（3.68×） | 2203 ms | 646 ms（3.41×） |
| load 事件 | 457 ms | 153 ms（2.99×） | 2208 ms | 785 ms（2.81×） |
| 首次内容绘制（FCP） | 96 ms | 88 ms（1.09×） | 380 ms | 304 ms（1.25×） |
| 从导航到 load 的长任务总时长 | 323 ms | 76 ms（4.25×） | 1875 ms | 528 ms（3.55×） |
| 全部长任务总时长 | 323 ms | 76 ms（4.25×） | 2663 ms | 784 ms（3.40×） |

结论要说清楚：**这是一轮约 3–4 倍的真实提速，不是 50–100 倍。** 静态页的 FCP 原本就由很短的首屏 HTML 决定，网络延迟和浏览器启动占了大头；剩余时间主要花在解析约 296 KB 的应用脚本和创建约 4,800 个 DOM 节点上。要把 CPU 侧再提高一个量级，需要继续把下方模块拆成按视口懒初始化并重写 DOM 生成，收益会递减、交互回归风险更高。国内访问还受 GitHub Pages 线路影响，前端拆分不能替代网络线路本身的优化。

以后从外部重灌全量快照时，要保持 `assets/atlas-app.js` 顶部的 `window.__ATLAS_INDEX__` 索引和 `assets/atlas-notes.js` 的 `window.__ATLAS_CONTENT__` 正文包同步；只改笔记文字时，改 `assets/atlas-notes.js` 对应的 `id` 条目即可，不要只删正文包里的条目，否则该条笔记会只剩摘要。页面内「从 flomo 导出更新」走的是本地 `localStorage` 数据，不受这套打包方式影响。

### V2.4.4：去外链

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

页面打开不需要构建。V2.6.0 重新排版了星图页面：暖纸底色、页头页脚、字体与卡片外观由 `assets/site.css` 和 `assets/atlas.css` 控制，旧版 Tailwind 编译样式不再作为星图主样式；图谱、搜索、页内交互由 `assets/atlas-app.js` 驱动（V2.9.0 起从 HTML 内联脚本拆出）。新增页面结构或改样式时直接改这几个手写 CSS 即可。页面内仍保留少量旧版工具 class 与图标规则，新增图标可在页面的 `atl-icons` 段按相同 mask 规则追加。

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
