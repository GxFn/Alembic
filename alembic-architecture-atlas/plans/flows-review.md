# 从发起任务到知识可见

2026-12-13 · Atlas 起点 `e9568dc85b4d2adc06b4bb7d35b4581b5756c6e3` · 产品内容锁 `515db00eec92c5912753133a61e89832be0c5c80`。开始前已核对检出、规则、既有交付和预览。只读参考了本地样板的流程切换与查证操作。所有业务语义取自 Alembic 本仓。

## 先沿三条路径读

|打开阅读器后的片段|改变条件|先看什么|
|---|---|---|
|`#/flows/bootstrap/http/E-19-06?against=failed&at=9&proof=test`|第二个任务仍然失败，只让第一项从完成变为失败|两例都先返回 202。第 8 步首次看到计数变化。第 9 步检查 `summary.completed` 和 `job.status`。再换到 CLI 等待例核对退出码。|
|`#/flows/cancel/late/E-19-10?against=normal&at=4&proof=test`|相同 A、B 回调抵达前是否已成功取消|第 2 步分开。第 4 步互换，跟踪同一份 A 结果。对照 `userCancelled`、三项计数与 `A.result`。|
|`#/flows/strict/lost/E-22-03?against=ok&at=3&proof=test`|让私有发布完成后交回空值|先看报错与两条缺失的日志，再展开第 4 条断言，核实私有库中编号仍为 active。|

每个例子独立。不同入口、请求、数据库或测试替身的观察只用于对照。推演不制作统一的请求编号，也不把前一组的条目传给下一组。图谱内所有产品用例均为静态查阅。测试标题、匹配器和行段可直接打开。

## 八组判断

|组别|情境 / 步骤|源码、调用者与结果边界|
|---|---:|---|
|首扫返回|6 / 39|[coldstart](../../bin/cli.ts#L762) 直接进入 full，`--wait` 还决定 `skipAsyncFill`。[HTTP](../../lib/http/routes/jobs.ts#L289) 先返回任务编号，普通后台路径另经[计划门面](../../lib/recipe-pipeline/RecipePipelineFacade.ts#L54)。文件与行数预算取计划投影。CLI 的 JSON、交付、技能、等待开关与 POST 字段不一一对应。准备不足可产生 `skipped / ai-unavailable`，要核对任务内结果。|
|取消与迟到|3 / 16|[测试中的回调次序](../../test/unit/GenerateTaskManager.test.ts#L47) 覆盖先取消再完成。[作业收尾](../../lib/daemon/jobs/DaemonJobRunner.ts#L943) 另查持久终态。[HTTP 投影](../../lib/http/routes/jobs.ts#L642) 保留已取消状态。只停止轮询没有发送取消。两层证据各自成立，未做服务端竞态实验。|
|路径快照|3 / 15|[路径差集](../../lib/project-facts/ProjectContextWorkflowFacts.ts#L837) 中新增一项是 1/3，删除一项是 1/1，同路径改正文是 0/2。`modified` 为空。条目审计、来源和用户请求另行参与。固定普通 CLI 无等待时内部派发为零，不能据路径差集反推执行名单。|
|维度调度|2 / 8|[独立计划夹具](../../test/unit/KnowledgeRescanPlan.test.ts#L84) 请求 api、ui、storage。api 只核实，ui 要产出，storage 跳过。普通、非内联、非控制器、非按模块时，[派发点](../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L822) 还要求未跳过填充。两种初始报告都可能为 filling。|
|批量发布|3 / 12|[按输入逐项结算](../../lib/http/routes/knowledge.ts#L491)，回执全缺、只收到一份、全部收到分别为 0、1、2 项成功。[零成功](../../test/unit/KnowledgeWriteReceiptBoundary.test.ts#L163) 的 `confirmed` 为真，`partial` 为假。未知项需要回读，未验证知识库实际结果。|
|严格发布|2 / 8|[私有候选](../../lib/recipe-pipeline/generate/strict/StrictPrivateCorpusRuntime.ts#L794) 已激活时跳过发布，本例限定需要发布。[丢失回执夹具](../../test/integration/StrictRecipePipelineFacade.integration.test.ts#L78) 先写再丢回执，缺少封存和公开准备日志。正常例单独核对切换和封账，不能据此宣告某个内容可被搜索。|
|按编号查证|3 / 6|[SQLite 集成夹具](../../test/integration/SearchPipeline.test.ts#L222) 的引擎索引有四项。URLSession 的首项是 se-1。弃用的 se-5 未命中，未断言结果数。空查询才有明确的零条断言。这里只从引擎接口进入。|
|检索降级|3 / 7|[HTTP 路由](../../lib/http/routes/search.ts#L371) 消费引擎返回的 `semanticUsed`、`vectorUsed` 和降级原因。嵌入失败时主引擎可返回稀疏结果。主引擎抛错才走兼容分组，`totalResults` 为零来自空集合替身。本组没有连到上面的数据库。|

## 查证口径

- [事实源](../flows) 维护情境、动作与变化字段。时间线、步骤判断、首次分歧、最终结果表和搜索共用这一份数据。输入与返回字段分开对照。箭头对应时间次序，原图沿用各自的箭头定义。
- [编译检查](../scripts/flows.mjs) 核对声明、E 编号、可选的原条件和源码范围。每个断言以 AST 起始行查找，保留完整用例标题和匹配器。与原条件一致时传入条件选择，否则只定位相关关系。原图提供上下文，当前推演的具体证据以本步页签为准。
- [步骤台账](flows.json) 共 111 步，35 步有直接断言，38 步有间接覆盖，38 步仅据源码推导。共用前缀按不同情境计入步骤。直接断言只证明各步说明限定的对象。未验证的产物、终态或具体计数在步骤与对照表内明示。
- 521 次定位包含实现或调用片段 270 次、合同或输入 126 次、断言 125 次。按路径与行段去重后共有 219 个位置，涉及 42 个文件，其中 16 个测试文件含 69 处不同断言。复用 7 个入口声明、42 条原图关系和 18 个已有条件。原有 22 个专题、6 条旅程、54 篇文档、244 条业务关系、207 项入口、32 组 104 个条件和导入编号均保留。
- 产品观察见 [P02、P03、P11–P13、P20、P23、P24](issues.md)。本轮未改产品。优先补充的独立产品验证是让同一受控夹具同时检查执行维度、任务查询和按目标编号回读，防止从任务终态外推知识可见。

## 浏览器验收

[推演回执](../proof/flows/report.json) · [既有图谱](../proof/browser.json) · [声明和情境](../proof/reading/report.json) · [便携包核验](../proof/flows/portable.json)

|尺寸|抽查位置|浅色|深色|
|---|---|---|---|
|1440 × 900|终端退出、失败计数与双轨末步|[图](../proof/flows/1440-light.jpg)|[图](../proof/flows/1440-dark.jpg)|
|1280 × 720|严格发布的报错、断言和公开切换字段|[图](../proof/flows/1280-light.jpg)|[图](../proof/flows/1280-dark.jpg)|
|865 × 900|HTTP 受理后仍有执行与回读步骤|[图](../proof/flows/865-light.jpg)|[图](../proof/flows/865-dark.jpg)|
|390 × 844|取消后迟到的 A 与未改变的结果|[图](../proof/flows/390-light.jpg)|[图](../proof/flows/390-dark.jpg)|

[浏览器检查](../scripts/flow-browser.mjs) 为每个默认对照单独指定首处分歧、总步数、终点和关键值。逐步点击三类证据页签，核对每个行段地址与当前时刻。另从声明索引进入真实实现，验证互换、复制链接内容、刷新、浏览器后退、快捷键、精确搜索和图中定位。用专用页捕获复制参数，未写入系统剪贴板。首轮连续搜索发现输入框有内容时 Esc 只清空文字，已修正一次按键关闭弹窗并增加回归检查。

便携验收使用解压目录的静态服务和浏览器触摸模拟。手机尺寸是 Chrome 视口，未覆盖实体手机、其他浏览器内核或系统剪贴板权限。整个过程未安装依赖、执行根脚本、启动模型、创建真实任务、发布知识或写入产品状态。

## 本次回执

本轮交付签名 `53ef38e54ed260fffa67bf66ee7282ab08293e2f17e97bb59dfc65a5e40ce912`。验收时的 Git HEAD 为 `e9568dc`。验收后用户授权本地提交，未推送。静态站点与便携包为原有本地忽略产物。

|在 Atlas 目录执行的检查|退出码|所核对的内容|
|---|---:|---|
|`npm run refresh:ledger`|0|AST 断言、来源指纹、入口与条件台账|
|`npm run check`|0|类型、格式、9 组语义检查、结构与来源、构建、Chrome、图形回执一致性|
|`npm run check:browser` 和 `npm run check:diagrams`，随上项执行|0|216 个布局无记录问题，18 项交互，207 个独立声明，104 个原条件与 24 次重点回查，25 个新情境全部切换，111 步逐一检查三类证据入口|
|`unzip -tq` 与解压后独立服务复验|0|5 个静态资源与原预览和构建逐字节一致。触摸模拟复查 25 个结局、4 次独立断言与原图往返，另查旧条件链接|
|`git diff --check` 与新增文本空白检查|0|工作树内变更范围仅限本图谱，无新增尾随空白|

便携包 `artifacts/alembic-reader.zip` 的 SHA-256 为 `633f97d23c2b8985bbb35d506dada3ff85e5f2eced6ce0dd547efb1293cee8e8`。原包的运行方式、许可证与五组阅读对比保留，解压后运行 `node scripts/serve.mjs`，从首页进入业务推演。
