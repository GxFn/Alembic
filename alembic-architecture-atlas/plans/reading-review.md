# 从问题回到源码，再回到图中

2026-12-12 · 主仓基线 `515db00eec92c5912753133a61e89832be0c5c80` · 本轮只改独立 Atlas。上一轮的文稿、图源、台账、浏览器记录和便携阅读器已[单独归档](archive/README.md)。

## 走一遍最短查证路线

打开「命令与路由」，搜 coldstart。选择声明后可切换到处理函数，也可从旁边的「沿实现查证」选择部分维度失败。进入图中路径后，青色显示条件涉及的关系，紫色指向正在核对的一条。需要澄清时查看实现行段、测试断言，再点「返回图中」。图形会把同一条线或窄屏步骤带回视野。切换条件不会发起扫描。

|入口|声明|处理函数|阅读器链接片段|
|---|---|---|---|
|alembic coldstart|[cli.ts L735](../../bin/cli.ts#L735)|[L745–919](../../bin/cli.ts#L745)|`#/entry/A-59b655bae6b8`|
|alembic rescan|[cli.ts L925](../../bin/cli.ts#L925)|[L934–1064](../../bin/cli.ts#L934)|`#/entry/A-b86991b3fa5b`|
|POST /api/v1/jobs/bootstrap|[jobs.ts L289](../../lib/http/routes/jobs.ts#L289)|[L289–312](../../lib/http/routes/jobs.ts#L289)|`#/entry/A-b14c904f2941`|
|POST /api/v1/jobs/rescan|[jobs.ts L314](../../lib/http/routes/jobs.ts#L314)|[L314–337](../../lib/http/routes/jobs.ts#L314)|`#/entry/A-a882c38180c8`|

两个 POST 的共同挂载点在 [HttpServer.setupRoutes](../../lib/http/HttpServer.ts#L259)。页面提供独立的挂载定位。原来的文件概览和业务证据深链接继续有效。

## 哪些成果沿用，哪些是这次新增

|范围|上一轮已核实，本轮做回归|本轮补足|
|---|---|---|
|内容|22 个专题、4 篇初读、6 条旅程，54 篇和 244 条业务关系。超时规范保留为教学示例。|[CLI 与 HTTP 对读](../maps/02/README.md)逐项分清轮询、受理、维度结果、知识回执、检索和规则。22 个依赖页专讲成员使用与间接协作。|
|图形|11 先挂接完成监听再派发。19 取消后的晚到结果保持 E-19-10。所有 2,514 个 I 编号保留，Promise 回调解析及历史使用位置不退回旧逻辑。|入口按职责折叠，普通滚轮读页，Ctrl 或 ⌘ 配合滚轮才缩放。小屏以入口和当前邻居为起点。终止分支使用停止标记，不点亮未到达的目标。|
|证据|保留全部 200 处既有正文查证入口、原 E 编号和原条件顺序。|正文现含 201 处 E/I 查证和 10 处声明跳转。207 个声明各自可寻址。按条件区分断言与缺口，支持跨源码页回图。|
|验收|保留 17 组交互与 216 个图形视口组合。|增加 3 组语义回归，逐一渲染 207 个声明并检查 104 个条件。6 组代表分支在四个窗口往返共 24 次。另从终端与 HTTP 入口各走 4 次。|

## 同一条关系在不同条件下如何读

[逐条件表](scenarios.json)以文档、情境和选项序号标识每种情况。表内包含高亮顺序、停止原因、真实源码行段和分支级断言。所有条件沿用原关系编号。62 项有直接断言，19 项只能说明相关环节，23 项只有源码。这里按条件计数，不能与 244 条业务关系的统计相加。

|问题|条件与关系|怎么判断|
|---|---|---|
|未知服务名|`04?case=root&choice=2` · E-04-03|[get 的未注册检查](../../lib/injection/ServiceContainer.ts#L310)在调用工厂前抛错。成功取用的测试没有验证此分支，页面明确只给源码。|
|部分维度失败|`02?case=wait&choice=2` · E-02-08|[终端循环](../../bin/cli.ts#L862)把失败也计为结束。失败任务摘要的断言只间接支撑命令行判读。|
|迟到完成事件|`19?case=cancel&choice=2` · E-19-10|[HTTP 断言](../../test/unit/JobsRoute.test.ts#L524)仍为 cancelled，高亮仅指向已取消的回环。|
|批量确认但零成功|`14?case=batch&choice=1` · E-14-08|[批量夹具](../../test/unit/KnowledgeWriteReceiptBoundary.test.ts#L163)中成功集合为空、两项未知。确认标志不能替代写回执。|
|严格发布丢失回执|`22?case=cas&choice=1` · E-22-03|[私有激活检查](../../lib/recipe-pipeline/generate/strict/StrictPrivateCorpusRuntime.ts#L797)缺回执即停止。[测试](../../test/integration/StrictRecipePipelineFacade.integration.test.ts#L112)核对未出现公开准备记录。|

## 画面与实测

[并排查看五组同尺寸截图](../proof/reading/compare.html) · [改前记录](../proof/reading/before/measure.json) · [720 高窗口记录](../proof/reading/before/measure720.json) · [本轮浏览器回执](../proof/reading/report.json)

|问题|尺寸|改前|改后|
|---|---|---|---|
|命令表点击 coldstart|1440 × 900|[只有文件概览](../proof/reading/before/entry.jpg)|[定位声明和处理函数](../proof/reading/after/entry.jpg)|
|回到末条关系|1280 × 720|[高亮在视口下方](../proof/reading/before/return720.jpg)|[聚焦第八步](../proof/reading/after/return720.jpg)|
|文件画布|1440 × 900|[旧控制栏](../proof/reading/before/files.jpg)|[折叠数量和操作提示](../proof/reading/after/files.jpg)|
|第 11 专题入口|390 × 844|[入口超出屏幕](../proof/reading/before/mobile.jpg)|[完整入口与相邻项](../proof/reading/after/mobile.jpg)|
|时序定位|1440 × 900|[固定回图框顶部](../proof/reading/before/return.jpg)|[条件路径与选中箭头](../proof/reading/after/return.jpg)|

此前 207 项只落到 27 个文件地址，现在 27 个文件各自保留概览，声明链接为 207 个。在 1280 × 720 窗口，旧版箭头上缘约在 y=785，超出下边界。新版核对选中标签与图内可视区域、浏览器视口及页头的位置。截图的浏览器、主题和尺寸按组一致。旧版 720 高样本由本轮开始时保留的静态构建再次打开采集。

## 验证限制

本轮不运行产品命令、不改根配置或其他仓库、不触发真实模型调用。未执行新的产品测试，产品断言指向基线源码。浏览器验证使用独立 Chrome 配置和静态构建，手机尺寸属于浏览器视口验证，未覆盖实体触屏设备或不同浏览器内核。全库文件图按一跳展开，旧版未解析的脚本、类型路径和运行时表达式见[产品问题表](issues.md)。
