---
{
  "id": "10-files",
  "title": "知识生产调度的文件依赖",
  "question": "哪几个文件真正决定任务进入哪条路线？",
  "diagramId": "F-10",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/recipe-pipeline/RecipePipelineFacade.ts",
    "lib/recipe-pipeline/plan/PlanSelectionGate.ts",
    "lib/recipe-pipeline/generate/ColdStartWorkflow.ts",
    "lib/recipe-pipeline/generate/strict/StrictProductionContracts.ts",
    "lib/recipe-pipeline/generate/DeepMiningRoundGate.ts",
    "lib/recipe-pipeline/generate/ModuleMiningWorkflow.ts",
    "lib/daemon/jobs/DaemonJobWorkflowHelpers.ts",
    "lib/daemon/jobs/DaemonJobRunner.ts",
    "lib/recipe-pipeline/generate/GenerateWorkflow.ts"
  ],
  "schemaPaths": [
    "lib/recipe-pipeline/generate/strict/StrictProductionContracts.ts",
    "lib/daemon/jobs/DaemonJobWorkflowTypes.ts",
    "lib/recipe-pipeline/generate/GenerateWorkflow.ts"
  ],
  "testPaths": [
    "test/unit/DaemonJobRunnerPlanGate.test.ts",
    "test/unit/RecipePipelineFacadeStrict.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "恢复决策所引路径或导入变化"
  ],
  "sourceFingerprint": "0663fb669d31231473f3075c0d4627ba5c83e0a0711e01afee42d8c3d5db42ee",
  "related": [
    "10"
  ]
}
---

# 哪几个文件真正决定任务进入哪条路线？

从 DaemonJobRunner.ts 向下找 RecipePipelineFacade.ts，再展开规划器和三个执行方向。

一个模型调用超时，能否推断重扫没有运行？先确认出错的是首次规划、后来一轮的规划，还是某次维度执行。

<!-- diagram -->

## 图中术语

门面承接后台作业。图上的动态导入表示运行时可以按需加载，是否进入由条件决定。

## 沿导入核对使用位置

跟随[后台执行器](#I-67c891ba1616)到统一入口。先读[严格参数解析](#I-82043a50e76c)，再读[规划函数](#I-488dee564433)的实际使用行，确认严格请求和普通请求的分流。

选中 PlanSelectionGate.ts 的上游，比较普通首扫、多轮深挖与模块定向三个使用位置。再查 runGenerateWorkflow。门面和深挖均引用该函数，模块定向另有自己的 Agent 入口。

## 同一个门面怎样把参数送到不同实现？

RecipePipelineFacade 在执行阶段读取 strictProduction、kind 和 generationStage。普通首扫把计划投影传给 full，深挖和模块定向分别进入自己的执行文件。定位调用时先核对参数属于哪个阶段。

DaemonJobWorkflowHelpers 负责装配和规整参数。cli.ts 的冷启动回调可以直接使用 GenerateWorkflow，查所有调用方时应打开全库上游，不能停在后台门面。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-10。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-67c891ba1616"></a>I-67c891ba1616 | 静态 · ../../recipe-pipeline/RecipePipelineFacade.js | [lib/daemon/jobs/DaemonJobRunner.ts L12](../../../lib/daemon/jobs/DaemonJobRunner.ts#L12) | 未覆盖，仅验证导入语法 |
| <a id="I-ec76d95e22df"></a>I-ec76d95e22df | 静态 · ./DaemonJobWorkflowHelpers.js | [lib/daemon/jobs/DaemonJobRunner.ts L22](../../../lib/daemon/jobs/DaemonJobRunner.ts#L22) | 未覆盖，仅验证导入语法 |
| <a id="I-c91173da6ec0"></a>I-c91173da6ec0 | 再导出 · ./DaemonJobWorkflowHelpers.js | [lib/daemon/jobs/DaemonJobRunner.ts L44](../../../lib/daemon/jobs/DaemonJobRunner.ts#L44) | 未覆盖，仅验证导入语法 |
| <a id="I-12c948686f34"></a>I-12c948686f34 | 静态 · ../daemon/jobs/DaemonJobWorkflowHelpers.js | [lib/recipe-pipeline/RecipePipelineFacade.ts L11](../../../lib/recipe-pipeline/RecipePipelineFacade.ts#L11) | 未覆盖，仅验证导入语法 |
| <a id="I-c372e5cf89c2"></a>I-c372e5cf89c2 | 静态 · ./generate/DeepMiningRoundGate.js | [lib/recipe-pipeline/RecipePipelineFacade.ts L19](../../../lib/recipe-pipeline/RecipePipelineFacade.ts#L19) | 未覆盖，仅验证导入语法 |
| <a id="I-f9cdab2a73f7"></a>I-f9cdab2a73f7 | 静态 · ./generate/ModuleMiningWorkflow.js | [lib/recipe-pipeline/RecipePipelineFacade.ts L20](../../../lib/recipe-pipeline/RecipePipelineFacade.ts#L20) | 未覆盖，仅验证导入语法 |
| <a id="I-82043a50e76c"></a>I-82043a50e76c | 静态 · ./generate/strict/StrictProductionContracts.js | [lib/recipe-pipeline/RecipePipelineFacade.ts L21](../../../lib/recipe-pipeline/RecipePipelineFacade.ts#L21) | 未覆盖，仅验证导入语法 |
| <a id="I-488dee564433"></a>I-488dee564433 | 静态 · ./plan/PlanSelectionGate.js | [lib/recipe-pipeline/RecipePipelineFacade.ts L22](../../../lib/recipe-pipeline/RecipePipelineFacade.ts#L22) | 未覆盖，仅验证导入语法 |
| <a id="I-f55719abd46f"></a>I-f55719abd46f | 动态 · ./generate/GenerateWorkflow.js · executeRecipePipelineJob | [lib/recipe-pipeline/RecipePipelineFacade.ts L32](../../../lib/recipe-pipeline/RecipePipelineFacade.ts#L32) | 未覆盖，仅验证导入语法 |
| <a id="I-dceae52c4f03"></a>I-dceae52c4f03 | 动态 · ./generate/GenerateWorkflow.js · executeRecipePipelineJob | [lib/recipe-pipeline/RecipePipelineFacade.ts L55](../../../lib/recipe-pipeline/RecipePipelineFacade.ts#L55) | 未覆盖，仅验证导入语法 |
| <a id="I-0bceb5d498f0"></a>I-0bceb5d498f0 | 动态 · ./generate/GenerateWorkflow.js · executeRecipePipelineJob | [lib/recipe-pipeline/RecipePipelineFacade.ts L81](../../../lib/recipe-pipeline/RecipePipelineFacade.ts#L81) | 未覆盖，仅验证导入语法 |
| <a id="I-1bb50cb00a43"></a>I-1bb50cb00a43 | 静态 · ../../daemon/jobs/DaemonJobWorkflowHelpers.js | [lib/recipe-pipeline/generate/DeepMiningRoundGate.ts L10](../../../lib/recipe-pipeline/generate/DeepMiningRoundGate.ts#L10) | 未覆盖，仅验证导入语法 |
| <a id="I-dfa7dbca2c8c"></a>I-dfa7dbca2c8c | 静态 · ../plan/PlanSelectionGate.js | [lib/recipe-pipeline/generate/DeepMiningRoundGate.ts L27](../../../lib/recipe-pipeline/generate/DeepMiningRoundGate.ts#L27) | 未覆盖，仅验证导入语法 |
| <a id="I-5b7bfd96d9bc"></a>I-5b7bfd96d9bc | 动态 · ./GenerateWorkflow.js · runDeepMiningRounds | [lib/recipe-pipeline/generate/DeepMiningRoundGate.ts L38](../../../lib/recipe-pipeline/generate/DeepMiningRoundGate.ts#L38) | 未覆盖，仅验证导入语法 |
| <a id="I-66addba8990f"></a>I-66addba8990f | 类型 · ./strict/StrictProductionContracts.js | [lib/recipe-pipeline/generate/GenerateWorkflow.ts L9](../../../lib/recipe-pipeline/generate/GenerateWorkflow.ts#L9) | 未覆盖，仅验证导入语法 |
| <a id="I-a539add2626a"></a>I-a539add2626a | 静态 · ../../daemon/jobs/DaemonJobWorkflowHelpers.js | [lib/recipe-pipeline/generate/ModuleMiningWorkflow.ts L3](../../../lib/recipe-pipeline/generate/ModuleMiningWorkflow.ts#L3) | 未覆盖，仅验证导入语法 |
| <a id="I-a173ddd7fb71"></a>I-a173ddd7fb71 | 静态 · ../plan/PlanSelectionGate.js | [lib/recipe-pipeline/generate/ModuleMiningWorkflow.ts L16](../../../lib/recipe-pipeline/generate/ModuleMiningWorkflow.ts#L16) | 未覆盖，仅验证导入语法 |
| <a id="I-fd8b8ff1c85d"></a>I-fd8b8ff1c85d | 静态 · ../../daemon/jobs/DaemonJobWorkflowHelpers.js | [lib/recipe-pipeline/plan/PlanSelectionGate.ts L17](../../../lib/recipe-pipeline/plan/PlanSelectionGate.ts#L17) | 未覆盖，仅验证导入语法 |

继续阅读　[知识生产调度](../10/README.md)
