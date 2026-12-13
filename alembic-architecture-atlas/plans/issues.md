# 产品问题与核实边界

2026-12-12，基线 `515db00`。以下只在图谱中登记。静态风险没有在用户项目复现，不宜据此认定生产事故。

|编号|观察与证据|可确认的范围与建议|
|---|---|---|
|P01|[CLI 冷启动帮助](../../bin/cli.ts#L736) 写固定 9 个维度、与 Dashboard 一致。[中文说明](../../README_CN.md#L228) 描述 25 个维度。实际有[显式、计划和基础集](../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L429)三种来源。|可用维度总数与一次执行的选择数是两个问题。建议分别写明入口与选择逻辑。CLI 常规命令直调，后台首扫还有规划步骤。|
|P02|[CLI 普通首扫](../../bin/cli.ts#L769) 与[重扫](../../bin/cli.ts#L954) 将 wait 取反传给 skipAsyncFill。[清理](../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L157) 发生在判定为空和派发之前。|省略等待参数会影响是否填充。帮助中「默认骨架完成即退出」可能让读者以为仍有后台填充。建议明确重置和等待的独立效果。|
|P03|[首扫等待](../../bin/cli.ts#L845) 与[重扫等待](../../bin/cli.ts#L1008) 对 completed 和 failed 计数。生成管理器另有 [cancelled](../../lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts#L59)。|全部结束的提示可能含失败。若任务集合中持续保留 cancelled 且状态读取没有其他退出条件，轮询有滞留风险。该条件能否在两个 CLI 进程内发生还需专用中断夹具验证。|
|P04|[根文件地图](../../AGENTS.md#L113) 仍列小写 bootstrap、resident 和 workflows。[当前入口](../../lib/Bootstrap.ts#L54) 大小写不同，生产流程已位于 recipe-pipeline。[旧维护说明](../../lib/recipe-pipeline/README.md) 与[重扫兼容导出](../../lib/recipe-pipeline/sustain/KnowledgeRescanWorkflow.ts)需要区分。|图谱按真实文件和 [GenerateWorkflow 的延迟导入](../../lib/recipe-pipeline/generate/GenerateWorkflow.ts#L94) 展示，建议更新旧导航。|
|P05|[效果说明](../../docs/declared-effects.md#L31) 仍引用 auth.ts 与 resident 工具目录。[实时合同](../../docs/realtime-delivery-contract.md#L30) 指向 sse-sessions.ts。三处均未在当前跟踪源码找到。|只核实当前 HTTP 挂载、通知房间、事件读取与展示快照。不能用历史说明证明现有 SSE 具备同一重放时限。|
|P06|[项目基准脚本](../../scripts/bench-real-projects.mts#L51) 与[统计脚本](../../scripts/collect-test-project-stats.mts#L44) 引用 ProjectIntelligenceCompatibility.js，未发现对应主仓源文件。|两处静态引用待核，未执行这些会读实际项目的脚本。|
|P07|[旧路由探针](../../scripts/probe-decision-register-route.mjs#L7) 有三处直接导入 dist。当前本地已有 ServiceContainer.js，但另两个决策相关 JS 未见。|三处均不在跟踪源码索引内，产物存在性另行核过。未重建根产物，不据此保证或否定任意发布包的内容。|
|P08|[DimensionRestoreState](../../test/unit/DimensionRestoreState.test.ts#L6)、[GenerateDimensionAdmission](../../test/unit/GenerateDimensionAdmission.test.ts#L6)、[GenerateRuntimeInitializer](../../test/unit/GenerateRuntimeInitializer.test.ts#L7) 以相对路径 ../../#types 导入类型。|路径与包别名开头不同，主仓跟踪源码无法解析。仅类型导入在转译时可被移除，不能由此断定这些运行用例失败。|
|P09|[端到端搜索](../../test/e2e/FullPipeline.test.ts#L77) 检查响应存在，[语义检索夹具](../../test/integration/SearchPipeline.test.ts#L327) 只要求长度不小于零。|前者不能说明刚写入的条目被检索到，后者不能证明具体回退模式。图谱另引用明确比对编号与实际模式的断言。|

## 本轮复审补充

|编号|生产路径与证据|阅读与验收建议|
|---|---|---|
|P10|[CLI 重扫声明](../../bin/cli.ts#L928)含 --max-files，但[构造工作流请求](../../bin/cli.ts#L948)时未转发 opts.maxFiles。|命令索引保留声明，不能据它断定限制生效。应由参数到工作流入参的测试确定预期。|
|P11|[重扫报告](../../lib/project-facts/ProjectContextPresenters.ts#L89)从请求的生产会话、执行维度数与内联结果计算 asyncFill。[实际派发](../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L772)还检查 skipAsyncFill。|在无受控生产会话、有执行维度、无内联结果且跳过填充时，展示值可能仍为 filling。另有[较早的演化审核](../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L406)，不能据未带 --wait 断言完全没有模型调用。|
|P12|[准备失败](../../lib/recipe-pipeline/generate/execution/AiDimensionPreparation.ts#L238)可产生 skipped 和 ai-unavailable。[事件分类](../../lib/recipe-pipeline/generate/runtime/GenerateEventEmitter.ts#L188)没有把这个类型单独计入失败。若任务匹配且仍在运行，[任务管理器](../../lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts#L473)可把该结果记为 completed。|这是跨函数的静态推论。建议验证 [CLI 的 succeeded](../../bin/cli.ts#L879) 是否应另列跳过数。没有执行真实首扫。|
|P13|[文件清单差异](../../lib/project-facts/ProjectContextWorkflowFacts.ts#L836)只对比路径集合，modified 初始化为空，未对同路径正文作比较。|同名文件的内容变化不在这里计数。另查来源协调和证据审计。不能据此推断整个系统无法感知内容变化。|
|P14|[两份清理表清单](../../lib/service/cleanup/CleanupService.ts#L153)均未包含增量快照和来源表。[强制重扫注释](../../lib/service/cleanup/CleanupService.ts#L446)却把保留它们当作与普通清理的差异。|以两份常量及各自清理函数为准。上层意图和分析方式仍需分开核实。|
|P15|[中文说明](../../README_CN.md#L228)将收敛建议描述为只供参考。[多轮入口](../../lib/recipe-pipeline/generate/DeepMiningRoundGate.ts#L66)和[轮后判断](../../lib/recipe-pipeline/generate/DeepMiningRoundGate.ts#L161)会基于 shouldStop 结束循环。|限定到当前主仓 deepMining 路线，不外推到其他宿主和入口。|
|P16|[快照生产者清单](../../lib/daemon/observability/JobDisplaySnapshotStore.ts#L30)的前两个模块仍是旧位置，正式和证据不完整的快照都使用它。|查 [jobs 下的执行器](../../lib/daemon/jobs/DaemonJobRunner.ts)与 [observability 下的存储](../../lib/daemon/observability/JobDisplaySnapshotStore.ts)。这是路径元数据漂移，不能证明快照丢失。|
|P17|[独立快照 GET](../../lib/http/routes/jobs.ts#L225)进入[响应构造器](../../lib/http/routes/jobs.ts#L404)，可根据保留事件把展示材料写回。另见[文件存在断言](../../test/unit/JobsRoute.test.ts#L169)。|需收窄 [HTTP 读取无磁盘写入](../../docs/declared-effects.md#L26) 的表述。事件不足时仍可能返回未持久化结果。|
|P18|[批量发布注释](../../lib/http/routes/knowledge.ts#L479)提到 autoApprovableOnly。实际 [BatchIds](../../lib/shared/schemas/http-requests.ts#L28) 只声明 ids 与 confirmed，路由按输入数组逐项处理。|没有看到按这个选项筛选或预先去重。逐个核实 published 对象的 id，缺回执优先回读。|
|P19|[搜索请求体](../../lib/shared/schemas/http-requests.ts#L193)有 tag 和 tags。[GET](../../lib/http/routes/search.ts#L146) 读取 tags 或 tag，[POST](../../lib/http/routes/search.ts#L170) 顶层只取 tags。[主引擎实参](../../lib/http/routes/search.ts#L200)没有显式传 page。|不要由字段声明推断调用参数。当前 [POST 断言](../../test/unit/SearchRouteTelemetry.test.ts#L217)只验证复数 tags 等显式条件。|
|P20|[兼容知识查询](../../lib/http/routes/search.ts#L287)在 type=all 时把同一页装入两个分组，[总数](../../lib/http/routes/search.ts#L348)按组求和。|有重复计数可能。兼容服务实际收到查询词及分页，筛选条件的回显不证明所有过滤都已执行。|
|P21|[HTTP 规则导入](../../lib/http/routes/guardRules.ts#L327)读取 recipeId 和 rules 后调用 importRulesFromRecipe，[同名网关动作](../../lib/governance/gateway/GatewayActionRegistry.ts#L156)调用 createRule。|应分别验证两条公开调用。路由转发 ruleIds、sourceRecipeId 的行为也不能充当引擎过滤或实际持久化的证明。|
|P22|[初始化汇总](../../lib/cli/SetupService.ts#L209)将未抛错的步骤默认记为 ok。向量步骤[返回 skipped 或 warning](../../lib/cli/SetupService.ts#L745)时可能一并计入。|用户看到「全部成功」时仍需检查实际向量状态。用服务未注册、已存在索引和运行时异常三个输入分别验证。|


## 业务推演复核 · 2026-12-13

|编号|可复核的位置与现象|判读范围与建议|
|---|---|---|
|P23|[presentProjectContextColdStartResponse](../../lib/project-facts/ProjectContextPresenters.ts#L33) 对 `autoSkills`、`bootstrapCandidates` 给出固定的 `status: 'filling'` 和 `created: 0`。[ColdStartWorkflow](../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L336) 在 `skipAsyncFill` 为真时跳过派发，仍可返回这份初始报告。|初始报告无法证明有填充任务在运行。P02 说明命令开关，P11 是重扫的另一种展示逻辑。建议组合检查跳过派发、仍有维度和实际候选数量。|
|P24|[knowledge 路由 batch-publish](../../lib/http/routes/knowledge.ts#L509) 正常返回时填写 `success: true` 和 `publication.confirmed: true`。[unknownWriteSummary](../../lib/http/routes/knowledge.ts#L720) 在全部缺回执时给出 `partial: false`。[零成功断言](../../test/unit/KnowledgeWriteReceiptBoundary.test.ts#L163) 同时要求 `published: []`、`successCount: 0`、`unknownCount: 2`。|这是控制器确认语义。消费方若据此宣告两项都可见，会误读结果。按编号回读未知项，并分别展示已获回执、未知数与检索刷新结果。|

P03 的轮询计数、P11 的重扫展示、P12 的执行条件缺失、P13 的路径差集和 P20 的兼容计数仍适用。本次只记录证据。没有运行 CLI、写库、修补产品实现或替产品作出恢复决定。

## 计数口径

P06、P07、P08 合计 8 处字面量引用未能映射到跟踪源码。这些位置全部属于脚本和测试。另有 [CLI 依赖探测](../../bin/cli.ts#L1725) 与 [Skill 钩子加载](../../lib/service/skills/SkillHooks.ts#L417) 使用变量路径，单列在文件索引的解析边界，不计入字面量边。索引不执行这些表达式。

应用公开接口、模型服务、打包、项目重置和真实知识数据都未用于本次验收。不给其他仓库或宿主插件的健康状态下结论。
