---
{
  "id": "10",
  "title": "知识生产调度",
  "question": "同一个扫描入口，何时先做计划，何时直接重扫？",
  "diagramId": "G-10",
  "viewType": "恢复决策",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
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
    "09",
    "11",
    "12",
    "13",
    "22"
  ]
}
---

# 同一个扫描入口，何时先做计划，何时直接重扫？

**先看任务种类，再看该种类接受的选项。** 后台普通首扫先过规划。严格首扫有自己的规划器。重扫根据阶段进入普通增量、多轮深挖或模块定向。

团队想只检查网络层。若计划没有可执行的模块或维度，继续扩大范围可能超出预期成本。下图从后台任务开始，按实际判定顺序读。

<!-- diagram -->

## 图中术语

**任务种类**区分 bootstrap 与 rescan。**阶段**进一步限定重扫目标。**覆盖账本**记录模块与维度的已有产出，以及深挖轮次。

## 正常路径与成功判据

**首扫。** 门面先解析 strictProduction。合法严格请求带着后台任务的所有者标识进入 full，在首扫入口分到严格编排器。普通请求则先产生计划，把预算、事实、计划投影和显式维度交给 full。普通首扫仍需通过规划，显式维度在后续选择时优先。

**重扫。** 常规分支直接进入 incremental。deepMining 每轮重做规划，检查已有覆盖是否允许停止；需要继续时，以内联方式等待增量结果，登记当轮产出，再计算停止条件。moduleMining 根据项目地图选模块，直接调用 Agent 的模块接口。

**看数字前先认清口径。** 模块分支把模型报告数和持久化来源增量关联的条目数取较大值。比如模型报 0、持久结果有 2 个编号，返回 2。反过来，正的报告数也不能单独证明文件或来源已落库。

| 后台请求 | 先查什么 | 实际执行 |
|---|---|---|
| 普通首扫 | [规划结果](#E-10-02) | 全量模式，使用首扫实现 |
| 严格首扫 | [严格请求](#E-10-06) | 全量模式，使用专用编排器 |
| 普通重扫 | [请求实参](#E-10-05) | 增量工作流 |
| 多轮深挖 | [每轮停止条件](#E-10-08) | 可能在本轮执行前停止 |
| 模块定向 | [模块选择和计数](#E-10-09) | 直接执行模块分析 |

## 异常与恢复

严格请求格式错误会直接拒绝，避免退回普通重置。普通规划报错或没有可执行维度时记录失败事件并中止。深挖若已打开轮次后才失败，会先尝试关闭该轮再抛出。模块定向若无目标，或两种计数都为零，会抛错。对照[深挖的两轮夹具](#E-10-08)和[模块计数断言](#E-10-09)，可以看到同样的零值有不同含义。

## 设计取舍与职责边界

这里是后台门面的路由图。CLI 的 coldstart 与 rescan 会直接调用通用工作流。判断一次执行有没有经过此门面，优先看调用入口与任务编号。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-10。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-10-01"></a>E-10-01 | 后台请求 → 首扫规划 · 普通首扫 | [lib/recipe-pipeline/RecipePipelineFacade.ts L28](../../../lib/recipe-pipeline/RecipePipelineFacade.ts#L28) · [lib/recipe-pipeline/RecipePipelineFacade.ts L52](../../../lib/recipe-pipeline/RecipePipelineFacade.ts#L52) · [lib/recipe-pipeline/plan/PlanSelectionGate.ts L38](../../../lib/recipe-pipeline/plan/PlanSelectionGate.ts#L38) | 直接覆盖 [test/unit/DaemonJobRunnerPlanGate.test.ts L632](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L632) 普通后台请求触发规划调用，断言检查明确的阶段输入。 |
| <a id="E-10-02"></a>E-10-02 | 首扫规划 → 普通全量 · 计划通过 | [lib/recipe-pipeline/plan/PlanSelectionGate.ts L96](../../../lib/recipe-pipeline/plan/PlanSelectionGate.ts#L96) · [lib/recipe-pipeline/RecipePipelineFacade.ts L55](../../../lib/recipe-pipeline/RecipePipelineFacade.ts#L55) | 直接覆盖 [test/unit/DaemonJobRunnerPlanGate.test.ts L586](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L586) 替身收到具体预算、计划维度、项目事实和 full 模式。 |
| <a id="E-10-03"></a>E-10-03 | 首扫规划 → 停止执行 · 规划失败 | [lib/recipe-pipeline/plan/PlanSelectionGate.ts L113](../../../lib/recipe-pipeline/plan/PlanSelectionGate.ts#L113) · [lib/recipe-pipeline/plan/PlanSelectionGate.ts L149](../../../lib/recipe-pipeline/plan/PlanSelectionGate.ts#L149) | 直接覆盖 [test/unit/DaemonJobRunnerPlanGate.test.ts L453](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L453) 规划模型拒绝请求后，断言生成工作流没有被调用。 |
| <a id="E-10-06"></a>E-10-06 | 后台请求 → 严格首扫 · 专用请求 | [lib/recipe-pipeline/RecipePipelineFacade.ts L28](../../../lib/recipe-pipeline/RecipePipelineFacade.ts#L28) · [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L127](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L127) | 直接覆盖 [test/unit/RecipePipelineFacadeStrict.test.ts L38](../../../test/unit/RecipePipelineFacadeStrict.test.ts#L38) 使用严格请求时明确断言普通规划函数从未被调用。 |
| <a id="E-10-07"></a>E-10-07 | 后台请求 → 停止执行 · 严格参数错误 | [lib/recipe-pipeline/RecipePipelineFacade.ts L28](../../../lib/recipe-pipeline/RecipePipelineFacade.ts#L28) · [lib/recipe-pipeline/generate/strict/StrictProductionContracts.ts L29](../../../lib/recipe-pipeline/generate/strict/StrictProductionContracts.ts#L29) | 直接覆盖 [test/unit/RecipePipelineFacadeStrict.test.ts L53](../../../test/unit/RecipePipelineFacadeStrict.test.ts#L53) 缺少授权回执信息时明确拒绝该请求。 |
| <a id="E-10-04"></a>E-10-04 | 后台请求 → 专项分析 · 指定挖掘阶段 | [lib/recipe-pipeline/RecipePipelineFacade.ts L73](../../../lib/recipe-pipeline/RecipePipelineFacade.ts#L73) · [lib/recipe-pipeline/generate/DeepMiningRoundGate.ts L50](../../../lib/recipe-pipeline/generate/DeepMiningRoundGate.ts#L50) · [lib/recipe-pipeline/generate/ModuleMiningWorkflow.ts L19](../../../lib/recipe-pipeline/generate/ModuleMiningWorkflow.ts#L19) | 间接覆盖 [test/unit/DaemonJobRunnerPlanGate.test.ts L812](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L812) 仅断言深挖夹具内的工作流次数，不能同时证明模块分派。 |
| <a id="E-10-08"></a>E-10-08 | 专项分析 → 多轮深挖 · 按轮次决策 | [lib/recipe-pipeline/generate/DeepMiningRoundGate.ts L50](../../../lib/recipe-pipeline/generate/DeepMiningRoundGate.ts#L50) · [lib/recipe-pipeline/generate/DeepMiningRoundGate.ts L90](../../../lib/recipe-pipeline/generate/DeepMiningRoundGate.ts#L90) · [lib/recipe-pipeline/generate/DeepMiningRoundGate.ts L134](../../../lib/recipe-pipeline/generate/DeepMiningRoundGate.ts#L134) | 直接覆盖 [test/unit/DaemonJobRunnerPlanGate.test.ts L789](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L789) 两轮分别报告 2 和 0，断言停止原因为边际收益下降。 |
| <a id="E-10-09"></a>E-10-09 | 专项分析 → 模块定向 · 按模块计数 | [lib/recipe-pipeline/generate/ModuleMiningWorkflow.ts L25](../../../lib/recipe-pipeline/generate/ModuleMiningWorkflow.ts#L25) · [lib/recipe-pipeline/generate/ModuleMiningWorkflow.ts L53](../../../lib/recipe-pipeline/generate/ModuleMiningWorkflow.ts#L53) | 直接覆盖 [test/unit/DaemonJobRunnerPlanGate.test.ts L2323](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L2323) 模拟报告数为零，持久增量为二，断言成功结果记录了两个计数。 |
| <a id="E-10-05"></a>E-10-05 | 后台请求 → 普通增量 · 其余重扫 | [lib/recipe-pipeline/RecipePipelineFacade.ts L81](../../../lib/recipe-pipeline/RecipePipelineFacade.ts#L81) · [lib/daemon/jobs/DaemonJobWorkflowHelpers.ts L9](../../../lib/daemon/jobs/DaemonJobWorkflowHelpers.ts#L9) | 间接覆盖 [test/unit/DaemonJobRunnerPlanGate.test.ts L369](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L369) 断言普通重扫的任务仍在运行，未检查所有参数是否透传。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 普通计划可执行 · 选择出有效维度并通过阶段检查 | [E-10-01](#E-10-01) → [E-10-02](#E-10-02) | 直接覆盖 · [test/unit/DaemonJobRunnerPlanGate.test.ts L586](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L586)。替身收到具体预算、计划维度、项目事实和 full 模式。 |
| 规划失败 · 模型报错或投影没有可执行维度 | [E-10-01](#E-10-01) → [E-10-03](#E-10-03) | 直接覆盖 · [test/unit/DaemonJobRunnerPlanGate.test.ts L453](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L453)。规划模型拒绝请求后，断言生成工作流没有被调用。 |
| 严格请求有缺项 · 提供了严格请求，却没有有效授权信息 | [E-10-07](#E-10-07) | 直接覆盖 · [test/unit/RecipePipelineFacadeStrict.test.ts L53](../../../test/unit/RecipePipelineFacadeStrict.test.ts#L53)。缺少授权回执信息时明确拒绝该请求。 |
| 模块有持久增量 · 模型报告 0 个，来源增量关联到 2 个新条目 | [E-10-04](#E-10-04) → [E-10-09](#E-10-09) | 直接覆盖 · [test/unit/DaemonJobRunnerPlanGate.test.ts L2323](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L2323)。模拟报告数为零，持久增量为二，断言成功结果记录了两个计数。 |
| 模块没有产出 · 模块报告与持久增量都是 0 | [E-10-04](#E-10-04) → [E-10-09](#E-10-09) | 直接覆盖 · [test/unit/DaemonJobRunnerPlanGate.test.ts L2430](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L2430)。模块结果为空时，作业记录为 failed，错误信息为 moduleMining produced zero recipes。 |
| 深挖收益下降 · 夹具先报告 2 个，下一轮 0 个，并满足停止条件 | [E-10-04](#E-10-04) → [E-10-08](#E-10-08) | 直接覆盖 · [test/unit/DaemonJobRunnerPlanGate.test.ts L789](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L789)。两轮分别报告 2 和 0，断言停止原因为边际收益下降。 |

继续阅读　[知识生产调度的文件依赖](../10/file-dependencies.md) · [项目事实与代码图](../09/README.md) · [全量首扫](../11/README.md) · [增量重扫与演化](../12/README.md) · [模型与 Agent 执行](../13/README.md) · [严格生产与公开切换](../22/README.md)
