---
{
  "id": "story",
  "title": "业务主线",
  "question": "跟着一条超时约定，从发现走到复核",
  "diagramId": "G-story",
  "viewType": "教学时序",
  "truthKind": "教学推演 · 生产路径与夹具分列",
  "reviewDepth": "关键路径与分支逐条复核",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/project-scope/ProjectScopeRegistry.ts",
    "lib/project-scope/ProjectScopeAnalysis.ts",
    "lib/project-facts/CertifiedProjectFactsRuntime.ts",
    "lib/recipe-pipeline/plan/PlanSelectionGate.ts",
    "lib/recipe-pipeline/RecipePipelineFacade.ts",
    "lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts",
    "lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts",
    "lib/tools/ToolContextFactory.ts",
    "lib/injection/modules/KnowledgeEvolutionModule.ts",
    "lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts",
    "lib/recipe-pipeline/generate/execution/consumers/DimensionResultConsumer.ts",
    "lib/http/routes/knowledge.ts",
    "lib/http/routes/search.ts",
    "lib/http/routes/guardRules.ts",
    "lib/http/routes/guard.ts",
    "lib/project-facts/ProjectContextWorkflowFacts.ts",
    "lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts"
  ],
  "schemaPaths": [
    "lib/recipe-pipeline/generate/GenerateWorkflow.ts",
    "lib/injection/ServiceMap.ts"
  ],
  "testPaths": [
    "test/unit/ProjectScopeRegistry.test.ts",
    "test/unit/ProjectContextCertifiedAdapters.test.ts",
    "test/unit/DaemonJobRunnerPlanGate.test.ts",
    "test/unit/GenerateSessionConsumer.test.ts",
    "test/unit/V2ToolSystem.test.ts",
    "test/unit/GenerateDimensionConsumer.test.ts",
    "test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts",
    "test/integration/SearchPipeline.test.ts",
    "test/unit/GuardModuleFileFirst.test.ts",
    "test/unit/KnowledgeRescanPlan.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "教学时序所引路径或导入变化"
  ],
  "sourceFingerprint": "a9360aff9de75e86a71b386aecc7690a609ba538b258af6890f02c6b460ab57d",
  "related": [
    "objects",
    "j1",
    "j3",
    "17"
  ]
}
---

# 跟着一条超时约定，从发现走到复核

**教学案例。** 假设你发现网络客户端已经为普通请求设置了超时。代码证明了这里有这种做法，还不足以说明它适用于所有请求。审核时先追问，长连接是否例外？

下图沿普通后台分析走到提交，再分别看发布、检索、规则检查和重扫。不同步骤有各自的源码与测试依据。它们没有在真实项目里合并执行过。

<!-- diagram -->

## 图中术语

计划决定要分析哪些问题。维度是其中一类问题。提交记录说明工具返回了什么。来源引用指向实际代码，条目编号用于回读知识，规则编号用于核对违规。

## 第 1 到 3 步，目标代码有没有进入分析

先找[项目成员和文件清单](#E-STORY-02)。客户端在仓库里，却不在这次项目范围内，下一步就不该期待规划器从中总结规范。即使清单正确，也要看[真正传给执行器的维度](#E-STORY-03)。

## 第 4 到 6 步，分析文字有没有变成候选

分析服务返回整段建议时，先查[是否提交成功](#E-STORY-05)。基线里的工具测试提交的是网络错误处理模式，网关由替身提供。它证明了请求和回复的形状，不能代替真实条目回读。随后对照[已接受提交的来源](#E-STORY-06)，核实约定出现在哪个封装、覆盖哪类请求。

## 第 7 到 9 步，同事怎样用上它

| 谁在验收 | 手里的输入 | 可以接受的证据 |
|---|---|---|
| 审核者 | 候选正文、来源和例外 | [单条发布回执](#E-STORY-07)与同一编号的回读结果 |
| 接手者 | 「超时」与「最长等多久」 | [返回的条目编号与实际检索模式](#E-STORY-08) |
| 规则维护者 | 匹配条件、语言、正反输入 | [违规编号与规则启停结果](#E-STORY-09) |

第三行需要另行制定可执行的检测规则。测试用的是字符串 BAD，演示创建、停用与重新启用，不代表系统能识别任意缺少超时设置的代码。

## 第 10 步，源文件没有改名，规范还可靠吗

只把超时时间从一个值改成另一个值，路径集合可以完全不变。文件列表差异可能仍把它归为 unchanged。此时回到[来源与内容审计](#E-STORY-10)，决定旧条目是否还适用。

## 异常与恢复

若没有候选，先核对[维度是否被跳过](../13/README.md)。若已有候选但写回执缺失，先[按编号回读](../15/README.md)。若条目可见而 Guard 没报错，检查是否有可执行规则。重复首扫不能替代这三项核对。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-story。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-STORY-01"></a>E-STORY-01 | 本地宿主 → 项目事实 · 确定范围 | [lib/project-scope/ProjectScopeRegistry.ts L160](../../../lib/project-scope/ProjectScopeRegistry.ts#L160) · [lib/project-scope/ProjectScopeAnalysis.ts L104](../../../lib/project-scope/ProjectScopeAnalysis.ts#L104) | 直接覆盖 [test/unit/ProjectScopeRegistry.test.ts L82](../../../test/unit/ProjectScopeRegistry.test.ts#L82) 夹具断言实际成员列表只包含两个指定仓库。 |
| <a id="E-STORY-02"></a>E-STORY-02 | 项目事实 → 本地宿主 · 回读清单 | [lib/project-facts/CertifiedProjectFactsRuntime.ts L268](../../../lib/project-facts/CertifiedProjectFactsRuntime.ts#L268) · [lib/project-facts/CertifiedProjectFactsRuntime.ts L337](../../../lib/project-facts/CertifiedProjectFactsRuntime.ts#L337) · [lib/recipe-pipeline/plan/PlanSelectionGate.ts L60](../../../lib/recipe-pipeline/plan/PlanSelectionGate.ts#L60) | 直接覆盖 [test/unit/ProjectContextCertifiedAdapters.test.ts L242](../../../test/unit/ProjectContextCertifiedAdapters.test.ts#L242) 检查已知夹具的相对路径清单，未断言教学文件存在。 |
| <a id="E-STORY-03"></a>E-STORY-03 | 本地宿主 → 分析服务 · 请求计划 | [lib/recipe-pipeline/plan/PlanSelectionGate.ts L96](../../../lib/recipe-pipeline/plan/PlanSelectionGate.ts#L96) · [lib/recipe-pipeline/RecipePipelineFacade.ts L54](../../../lib/recipe-pipeline/RecipePipelineFacade.ts#L54) | 直接覆盖 [test/unit/DaemonJobRunnerPlanGate.test.ts L586](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L586) 核实规划输出被传入 full，夹具选择的是架构维度。 |
| <a id="E-STORY-04"></a>E-STORY-04 | 本地宿主 → 分析服务 · 运行维度 | [lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts L26](../../../lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts#L26) · [lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts L332](../../../lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts#L332) | 间接覆盖 [test/unit/GenerateSessionConsumer.test.ts L59](../../../test/unit/GenerateSessionConsumer.test.ts#L59) 用缺失维度测试说明单次调用完成的局限。 |
| <a id="E-STORY-05"></a>E-STORY-05 | 分析服务 → 知识服务 · 尝试提交 | [lib/tools/ToolContextFactory.ts L143](../../../lib/tools/ToolContextFactory.ts#L143) · [lib/injection/modules/KnowledgeEvolutionModule.ts L128](../../../lib/injection/modules/KnowledgeEvolutionModule.ts#L128) | 直接覆盖 [test/unit/V2ToolSystem.test.ts L276](../../../test/unit/V2ToolSystem.test.ts#L276) 真实工具路由配合 createOrStage 替身，直接断言返回 created 和编号。该夹具不证明实库写入。 |
| <a id="E-STORY-06"></a>E-STORY-06 | 分析服务 → 本地宿主 · 核实来源 | [lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts L49](../../../lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts#L49) · [lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts L142](../../../lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts#L142) · [lib/recipe-pipeline/generate/execution/consumers/DimensionResultConsumer.ts L477](../../../lib/recipe-pipeline/generate/execution/consumers/DimensionResultConsumer.ts#L477) | 直接覆盖 [test/unit/GenerateDimensionConsumer.test.ts L139](../../../test/unit/GenerateDimensionConsumer.test.ts#L139) 断言接受集合包含指定来源。详细文件位置来自夹具，超时条件为教学设定。 |
| <a id="E-STORY-07"></a>E-STORY-07 | 审核与使用者 → 知识服务 · 确认发布 | [lib/http/routes/knowledge.ts L331](../../../lib/http/routes/knowledge.ts#L331) · [lib/http/routes/knowledge.ts L260](../../../lib/http/routes/knowledge.ts#L260) | 直接覆盖 [test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts L222](../../../test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts#L222) 人工发布路由的夹具明确检查 active 与刷新报告。未实际发布教学规范。 |
| <a id="E-STORY-08"></a>E-STORY-08 | 审核与使用者 → 知识服务 · 独立查询 | [lib/http/routes/search.ts L197](../../../lib/http/routes/search.ts#L197) · [lib/http/routes/search.ts L372](../../../lib/http/routes/search.ts#L372) | 直接覆盖 [test/integration/SearchPipeline.test.ts L243](../../../test/integration/SearchPipeline.test.ts#L243) 独立关键词夹具断言 URLSession 查询命中 se-1。 |
| <a id="E-STORY-09"></a>E-STORY-09 | 审核与使用者 → 本地宿主 · 检查规则 | [lib/http/routes/guardRules.ts L176](../../../lib/http/routes/guardRules.ts#L176) · [lib/http/routes/guard.ts L39](../../../lib/http/routes/guard.ts#L39) | 直接覆盖 [test/unit/GuardModuleFileFirst.test.ts L52](../../../test/unit/GuardModuleFileFirst.test.ts#L52) BAD 规则命中有直接断言，超时匹配器属于教学设想。 |
| <a id="E-STORY-10"></a>E-STORY-10 | 本地宿主 → 项目事实 · 核实变更 | [lib/project-facts/ProjectContextWorkflowFacts.ts L836](../../../lib/project-facts/ProjectContextWorkflowFacts.ts#L836) · [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L344](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L344) · [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L475](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L475) | 间接覆盖 [test/unit/KnowledgeRescanPlan.test.ts L101](../../../test/unit/KnowledgeRescanPlan.test.ts#L101) 测试验证缺口维度，无法证明同一文件的内容变化实际触发模型重评。 |

继续阅读　[核心对象](../objects/README.md) · [第一次建立项目上下文](../j1/README.md) · [从候选到实际消费](../j3/README.md) · [Guard 与规则反馈](../17/README.md)
