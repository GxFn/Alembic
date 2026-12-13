# Alembic Architecture Atlas

从一个网络请求的超时约定开始，读懂 Alembic 如何发现、审阅、保留和使用工程知识。简体中文，离线运行。来源基线为 `alembic-ai@0.3.0` 的 `515db00eec92c5912753133a61e89832be0c5c80`。

## 打开图谱

在本目录中使用 Node.js 26.13.1 或更高版本与 npm。制作图谱需要当前 Alembic 的 Git 检出及源码，不加载产品运行时，无需配置任何模型。

```sh
npm ci
npm run dev
```

终端会打印本机空闲端口。访问输出的地址，服务仅绑定本机环回地址。可用 `PORT` 指定端口，编辑正典后重新构建并刷新。已构建的 `dist/` 只含五个静态文件，可整体移到另一台机器用本地静态 HTTP 服务打开。若同时携带 `scripts/serve.mjs` 并保持目录结构，直接运行 `node scripts/serve.mjs` 即可，无需安装依赖。浏览器用 fetch 加载图谱数据，请勿双击 HTML。内容含经筛选的本地源码片段，交付范围按源码权限管理。

本轮新增 [业务推演](plans/flows-review.md)。从首页或相关专题打开，直接地址为 `#/flows`。上一轮见 [阅读设计与验收](plans/reading-review.md)。[五组等尺寸截图](proof/reading/compare.html) 可直接离线切换。上一版已[保留归档](plans/archive/README.md)。

## 第一次读

1. [项目总览](maps/overview/README.md)　先认识本地服务、代码助手与审核网页。
2. [业务主线](maps/story/README.md)　从代码证据追到一条可消费的知识。逐步说明哪些是教学推演。
3. [核心对象](maps/objects/README.md)　弄清项目、任务、会话与知识条目的标识。
4. [设计原则](maps/principles/README.md)　用失败分支解释架构取舍。

从 [CLI 样板](maps/02/README.md) 切到 [文件图](maps/02/file-dependencies.md)，检索 `runGenerateWorkflow`，选择导入成员查看在哪个函数使用。点节点查看相邻关系，进入全库探索，再点另一个文件继续。全库模式的「全图」显示当前文件的全部直接关系，避免把 445 个文件挤在一屏。专题页的「全图」包括该专题所有选定文件。跨进程启动、容器按名取值和事件回调不伪造 import。

## 从发起任务到知识可见

1. 从「业务推演」的首扫组比较 `coldstart --wait` 与 `POST /api/v1/jobs/bootstrap`。再把对照改成「HTTP 零成功」，查看同为 `completed_with_errors` 时，`summary.completed` 如何影响后台终态。
2. 在「取消与迟到」选 A 的回调，互换两例。上轨看调用者，下轨看会话和结果。左右方向键逐步查看，Home 和 End 跳到两端。手机可点时间轴右侧的前后箭头。
3. 点「查证」切换源码、断言与合同。从原图、声明、处理函数或独立行段点「返回推演」。链接保留两侧情境、具体步骤和页签。同一 E 编号出现多次时，`at` 区分第几次回调。
4. 推演页使用 ⌘ K 或 Ctrl K 搜索问题、字段或编号，试试 `ai-unavailable`、`E-14-08` 与 `KNOWLEDGE_WRITE_RECEIPT_UNAVAILABLE`。按 Esc 返回。

[步骤台账](plans/flows.json) 按每个时刻标出依据和限制。[浏览器回执](proof/flows/report.json) 记录实际点选路径。测试来自产品基线的静态阅读，推演不会执行产品操作。

## 查证一个容易误解的结论

例如，首扫打印 succeeded 时，打开 [CLI 样板](maps/02/README.md#E-02-08) 的终端计数说明。沿向下的调用证据确认「模型是否执行」「是否有被接受的提交」「目标编号能否回读」。这三个问题各有不同依据。页面中的紫色虚线链接直接指向对应证据。文件图中点选只含类型的边与同向多种引用的边，可以分别核对成员的类型、构造、调用和导出位置。

## 阅读器操作

| 入口 | 可以做什么 |
|---|---|
| `#/catalog` | 按场景、架构、对象、依赖、状态与证据六个层次阅读 |
| `#/entrypoints` | 207 个独立入口，可切换声明与处理函数，查看挂载位置及文件概览。不会执行业务操作 |
| `#/entry/A-59b655bae6b8` | 首扫命令声明、处理函数和条件入口 |
| `#/entry/A-b14c904f2941` | 后台首扫请求、挂载点、受理条件及任务编号 |
| `#/doc/02?case=wait&choice=2&view=graph` | 终端部分维度失败，聚焦第八步 |
| `#/index` | 文件名、路径、符号、包和导入编号。从文件回到业务图 |
| `#/cases` | 检索情境，点选条件、展开对照表或复制当前分支 |
| `#/ledger` | 查看图形类型、审阅日期和来源指纹 |
| `#/doc/02?ev=E-02-05` | 直接定位 CLI 等待开关及其测试限度 |

按 ⌘K、Ctrl K 或 / 搜索。图中 Enter 打开关系，分步讲解用左右方向键。窄屏先读步骤，点击「查看原图」可操作同一幅图。普通滚轮用于阅读，Ctrl 或 ⌘ 加滚轮缩放画布。图面获得焦点后可用 +、−、0 和 Home 做放大、缩小、适配和恢复。文件图支持拖动节点、平移、重排和全屏，Esc 退出全屏。窄屏入口先显示一个相邻文件，再按列表选择。收藏、主题与视图偏好保存在当前浏览器来源，端口变更后不会共享。地址中的路径、证据编号和情境可直接分享给能访问同一服务的读者。

## 独立命令

| 命令 | 核验内容 |
|---|---|
| `npm run typecheck` | TypeScript 严格检查阅读器 |
| `npm run check:style` | 本目录 Biome 格式与控制语句花括号 |
| `npm run check:semantics` | 回归检查命令与回调归属、Promise 导入、类型及调用、声明和分支关系 |
| `npm run check:structure` | 文件、路由、图源、符号、边号、断言、链接及台账一致性 |
| `npm run check:current` | 对照跟踪路径库存、逐文件锁和每篇依赖指纹 |
| `npm run build` | 从 Markdown、JSON 图源和 AST 生成静态站点，打包本地 ELK 与图标 |
| `npm run check:browser` | 基于当前 dist 启动独立临时 Chrome，生成逐图、逐条件和推演回执，更新五组对照图与八张推演截图。保留 proof/reading/before 内的历史样本 |
| `npm run check:diagrams` | 检查已有回执是否匹配当前正典、源码、阅读器、浏览器用例与截图 |
| `npm run check` | 联合执行以上检查，包含构建后真实浏览器验收 |
| `npm run refresh:ledger` | 仅在已复审且指纹匹配时更新可派生的台账和 Markdown 离线表 |

浏览器检查使用已安装的 Chrome，或由 `ATLAS_CHROME` 指定 Chromium 可执行文件。测试配置、截图和中间结果都留在目录内。首次使用需要从 npm 获取图谱依赖，浏览和构建过程不依赖外站。`.npmrc` 将 npm 缓存放在本目录。无需全局安装或执行根仓库的任何 npm 命令。

## 内容与证据

声明、处理函数、可查证的源码和断言行段在构建时提取，随静态数据交付。`#/source` 仅显示已收录的行。不会根据链接访问本机文件系统。来源路径以仓库为基准。请按源码访问范围保管便携包。[情境台账](plans/scenarios.json) 按组、选项、路径和断言登记。[阅读回执](proof/reading/report.json) 保存逐项浏览器结果。

- [专题台账](plans/diagrams.md) 与 [文件台账](plans/files.md) 分别描述逐图、逐页和逐文件的审阅深度。完整入口清单与语法边见 [entrypoints.json](plans/entrypoints.json) 和 [dependencies.json](plans/dependencies.json)。
- `maps/<id>/README.md` 和可选的 `file-dependencies.md` 保存文稿和 JSON 元数据。`graph.json` 集中维护节点、交接、行号、断言、覆盖原因、情境与选中文件。渲染器不硬编码业务结论。`<!-- portable -->` 之后的表由同一图源生成。
- E 编号对应业务关系，I 编号由来源、目标、说明符、导入类型、成员及同形声明序位生成。原有 Promise 加载边保留初版说明符身份，展示成员取自回调参数。相对路径是文件身份。A 编号对应命令或路由。每条测试证据定位至具体 expect 调用，保留 matcher 和上下文。间接覆盖与无专门断言逐项写明。
- 本项目使用 ELK 分层排版与 SVG 交互，直接使用正交折点。时序图按实际或教学交接顺序排版。核心对象和任务状态图在图源内记录正交折点，检查器逐边核实起止位置和方向。动态计算路径、仅构建时可见的产物、包内实现、测试替身与真实运行分别标识。机器检查不能代替语义判断。
- [维护规则](AGENTS.md) · [交付说明](plans/delivery.md) · [产品问题与核实边界](plans/issues.md) · [浏览器回执](proof/browser.json)
