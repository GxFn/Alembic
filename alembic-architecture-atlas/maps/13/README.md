---
{
  "id": "13",
  "title": "模型与 Agent 执行",
  "question": "模型返回了文字，为什么候选数还是零？",
  "diagramId": "G-13",
  "viewType": "运行时序",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/recipe-pipeline/generate/execution/AiDimensionDispatcher.ts",
    "lib/recipe-pipeline/generate/execution/TaskManagerDispatch.ts",
    "lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts",
    "lib/recipe-pipeline/generate/execution/AiDimensionPreparation.ts",
    "lib/recipe-pipeline/generate/runtime/GenerateEventEmitter.ts",
    "lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts",
    "lib/recipe-pipeline/generate/execution/DimensionAdmission.ts",
    "lib/recipe-pipeline/generate/execution/SessionExecutionBuilder.ts",
    "lib/injection/modules/AgentModule.ts",
    "lib/recipe-pipeline/generate/execution/AgentRunProjections.ts",
    "lib/recipe-pipeline/generate/execution/consumers/DimensionResultConsumer.ts",
    "lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts",
    "lib/recipe-pipeline/generate/execution/AiDimensionFinalizer.ts",
    "lib/recipe-pipeline/generate/ColdStartWorkflow.ts"
  ],
  "schemaPaths": [
    "lib/recipe-pipeline/generate/execution/AiDimensionTypes.ts"
  ],
  "testPaths": [
    "test/unit/GenerateEventEmitter.test.ts",
    "test/unit/GenerateSessionExecutionBuilder.test.ts",
    "test/unit/GenerateProjection.test.ts",
    "test/unit/GenerateDimensionConsumer.test.ts",
    "test/unit/GenerateSessionConsumer.test.ts",
    "test/unit/AiDimensionFinalizer.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "运行时序所引路径或导入变化"
  ],
  "sourceFingerprint": "f212d6a889153c25f97159cfd891966c71478f131bb07125ff228de76fd93af9",
  "related": [
    "10",
    "11",
    "14",
    "19"
  ]
}
---

# 模型返回了文字，为什么候选数还是零？

**只有某个维度完成了符合条件的知识提交，宿主才会把它计为有效候选。** 读结果时把父会话、子维度、工具提交和实际条目分开核实。

网络维度给出了「每次请求应有超时」的说明。审核列表却找不到这条建议。先确认是否真的执行了该维度，再找提交工具的返回值，最后回查条目与来源。

<!-- diagram -->

## 图中术语

**父会话**协调一组维度。**子结果回调**允许单个维度先交回结果。**投影**把 Agent 的阶段数据整理为宿主可用的报告、提交计数和来源。

## 正常路径与成功判据

**执行前。** 首扫可用 setImmediate 把工作排到当前调用结束之后。准备步骤检查 AI 状态、执行服务及系统上下文工厂。会话执行器先处理复用的增量结果或检查点，只有未跳过的有效子计划才交给 Agent。

**子结果到达时。** 宿主从 analyze、quality_gate 和 produce 分别读取分析、质量判断和生产信息。优先从生产阶段取得工具调用，缺少该列表时再查运行记录。它只统计 knowledge 工具的 submit 动作，并排除明确失败的结果。某个维度无需候选时，生产计数为零。

**父结果返回后。** 检查应执行却缺失的维度。completedDimensions 统计返回结果的键数，其中可能有失败或取消项。完成摘要和候选计数各有来源，不能互相替代。随后普通首扫与重扫采用各自的收尾策略。

| 看到的信号 | 能确定什么 | 下一项核查 |
|---|---|---|
| 父调用返回 | 得到了会话级结果 | [失败、取消与缺失维度](#E-13-04) |
| 候选记为 1 | 该维度识别到一次有效提交 | [来源和摘要](#E-13-05) |
| 维度结束 | 这次任务已有状态 | [工作流收尾和持久化](#E-13-09) |

## 异常与恢复

[AI 不可用](#E-13-02)时，准备器会为各维度发出 skipped 和 ai-unavailable。完成事件的失败分类没有把这个 skipped 自动列为失败，因此看到 completed 也应核实跳过原因。若父级调用抛错，执行器记录后重新抛出；外层异步派发器记录错误。

[提交后的特定超时](#E-13-07)可以保留已有成果。其他执行问题未解决时有效计数可归零。若计数和来源不一致，回查原始提交及知识条目，不能只靠文字回复判断落库。

## 设计取舍与职责边界

宿主控制输入、回调与结果解释，模型内部执行止于 Agent 公共接口。任务管理器可先发出维度结束事件，完整工作流报告仍需收尾。重扫会跳过交付验证、百科生成与语义记忆这组工作，仍会调用结果持久化。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-13。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-13-01"></a>E-13-01 | 任务派发 → 维度管线 · 安排异步执行 | [lib/recipe-pipeline/generate/execution/AiDimensionDispatcher.ts L40](../../../lib/recipe-pipeline/generate/execution/AiDimensionDispatcher.ts#L40) · [lib/recipe-pipeline/generate/execution/TaskManagerDispatch.ts L55](../../../lib/recipe-pipeline/generate/execution/TaskManagerDispatch.ts#L55) · [lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts L62](../../../lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts#L62) | 未覆盖  未找到逐项核实事件循环调度和失败日志的行为断言。 |
| <a id="E-13-02"></a>E-13-02 | 维度管线 → 会话执行器 · 先查执行能力 | [lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts L26](../../../lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts#L26) · [lib/recipe-pipeline/generate/execution/AiDimensionPreparation.ts L238](../../../lib/recipe-pipeline/generate/execution/AiDimensionPreparation.ts#L238) · [lib/recipe-pipeline/generate/runtime/GenerateEventEmitter.ts L61](../../../lib/recipe-pipeline/generate/runtime/GenerateEventEmitter.ts#L61) · [lib/recipe-pipeline/generate/runtime/GenerateEventEmitter.ts L188](../../../lib/recipe-pipeline/generate/runtime/GenerateEventEmitter.ts#L188) | 间接覆盖 [test/unit/GenerateEventEmitter.test.ts L34](../../../test/unit/GenerateEventEmitter.test.ts#L34) 仅明确断言另一种异常状态调用失败登记，未断言 ai-unavailable 的完整处理。 |
| <a id="E-13-06"></a>E-13-06 | 会话执行器 → 子计划构造 · 剔除已跳过项 | [lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts L126](../../../lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts#L126) · [lib/recipe-pipeline/generate/execution/DimensionAdmission.ts L61](../../../lib/recipe-pipeline/generate/execution/DimensionAdmission.ts#L61) · [lib/recipe-pipeline/generate/execution/SessionExecutionBuilder.ts L92](../../../lib/recipe-pipeline/generate/execution/SessionExecutionBuilder.ts#L92) | 直接覆盖 [test/unit/GenerateSessionExecutionBuilder.test.ts L87](../../../test/unit/GenerateSessionExecutionBuilder.test.ts#L87) 给定跳过项后，断言送入父输入的维度只剩 a 与 b。 |
| <a id="E-13-03"></a>E-13-03 | 会话执行器 → Agent 服务 · 提交父输入 | [lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts L317](../../../lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts#L317) · [lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts L360](../../../lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts#L360) · [lib/injection/modules/AgentModule.ts L126](../../../lib/injection/modules/AgentModule.ts#L126) | 间接覆盖 [test/unit/GenerateSessionExecutionBuilder.test.ts L85](../../../test/unit/GenerateSessionExecutionBuilder.test.ts#L85) 仅验证输入的执行配置为 generate-session，未证明模型调用成功。 |
| <a id="E-13-07"></a>E-13-07 | Agent 服务 → 会话执行器 · 交回维度结果 | [lib/recipe-pipeline/generate/execution/SessionExecutionBuilder.ts L134](../../../lib/recipe-pipeline/generate/execution/SessionExecutionBuilder.ts#L134) · [lib/recipe-pipeline/generate/execution/SessionExecutionBuilder.ts L165](../../../lib/recipe-pipeline/generate/execution/SessionExecutionBuilder.ts#L165) · [lib/recipe-pipeline/generate/execution/AgentRunProjections.ts L101](../../../lib/recipe-pipeline/generate/execution/AgentRunProjections.ts#L101) | 直接覆盖 [test/unit/GenerateSessionExecutionBuilder.test.ts L327](../../../test/unit/GenerateSessionExecutionBuilder.test.ts#L327) 对无成功提交凭据的阶段超时，断言错误回调收到 timeout 及原因。 |
| <a id="E-13-08"></a>E-13-08 | 会话执行器 → 提交记账 · 识别有效提交 | [lib/recipe-pipeline/generate/execution/AgentRunProjections.ts L329](../../../lib/recipe-pipeline/generate/execution/AgentRunProjections.ts#L329) · [lib/recipe-pipeline/generate/execution/AgentRunProjections.ts L401](../../../lib/recipe-pipeline/generate/execution/AgentRunProjections.ts#L401) · [lib/recipe-pipeline/generate/execution/AgentRunProjections.ts L440](../../../lib/recipe-pipeline/generate/execution/AgentRunProjections.ts#L440) | 直接覆盖 [test/unit/GenerateProjection.test.ts L449](../../../test/unit/GenerateProjection.test.ts#L449) 同一维度两次提交，断言一个候选和一个拒绝结果。 |
| <a id="E-13-05"></a>E-13-05 | 会话执行器 → 提交记账 · 收集成功来源 | [lib/recipe-pipeline/generate/execution/consumers/DimensionResultConsumer.ts L467](../../../lib/recipe-pipeline/generate/execution/consumers/DimensionResultConsumer.ts#L467) · [lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts L49](../../../lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts#L49) · [lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts L142](../../../lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts#L142) | 直接覆盖 [test/unit/GenerateDimensionConsumer.test.ts L139](../../../test/unit/GenerateDimensionConsumer.test.ts#L139) 已恢复的超时夹具明确断言两个去重后的来源位置。 |
| <a id="E-13-04"></a>E-13-04 | Agent 服务 → 会话执行器 · 核实父结果 | [lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts L298](../../../lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts#L298) · [lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts L346](../../../lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts#L346) · [lib/recipe-pipeline/generate/execution/AgentRunProjections.ts L491](../../../lib/recipe-pipeline/generate/execution/AgentRunProjections.ts#L491) | 直接覆盖 [test/unit/GenerateSessionConsumer.test.ts L59](../../../test/unit/GenerateSessionConsumer.test.ts#L59) 子维度 ui 未返回时直接断言缺失回调收到 ui。 |
| <a id="E-13-09"></a>E-13-09 | 会话执行器 → 维度管线 · 交回统计并收尾 | [lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts L56](../../../lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts#L56) · [lib/recipe-pipeline/generate/execution/AiDimensionFinalizer.ts L90](../../../lib/recipe-pipeline/generate/execution/AiDimensionFinalizer.ts#L90) · [lib/recipe-pipeline/generate/execution/AiDimensionFinalizer.ts L194](../../../lib/recipe-pipeline/generate/execution/AiDimensionFinalizer.ts#L194) | 直接覆盖 [test/unit/AiDimensionFinalizer.test.ts L84](../../../test/unit/AiDimensionFinalizer.test.ts#L84) 重扫的完成摘要明确将交付、百科与语义记忆标为 skipped。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 执行条件缺失 · 维度报告含 skipped 和 ai-unavailable | [E-13-01](#E-13-01) → [E-13-02](#E-13-02) · 不进入执行器 | 仅源码 · 未找到该条件的专门断言。仅从准备分支与事件归类可以看出跳过，现有异常事件夹具没有直接断言此处的 ai-unavailable。 |
| 缺少维度 · 父调用返回，预期子结果缺失 | [E-13-01](#E-13-01) → [E-13-02](#E-13-02) → [E-13-06](#E-13-06) → [E-13-03](#E-13-03) → [E-13-04](#E-13-04) | 直接覆盖 · [test/unit/GenerateSessionConsumer.test.ts L59](../../../test/unit/GenerateSessionConsumer.test.ts#L59)。子维度 ui 未返回时直接断言缺失回调收到 ui。 |
| 有成功提交 · 正常完成且有成功提交调用 | [E-13-01](#E-13-01) → [E-13-02](#E-13-02) → [E-13-06](#E-13-06) → [E-13-03](#E-13-03) → [E-13-07](#E-13-07) → [E-13-08](#E-13-08) → [E-13-05](#E-13-05) | 直接覆盖 · [test/unit/GenerateDimensionConsumer.test.ts L139](../../../test/unit/GenerateDimensionConsumer.test.ts#L139)。已恢复的超时夹具明确断言两个去重后的来源位置。 |
| 收到分析文字 · 没有有效知识提交工具返回 | [E-13-01](#E-13-01) → [E-13-02](#E-13-02) → [E-13-06](#E-13-06) → [E-13-03](#E-13-03) → [E-13-07](#E-13-07) → [E-13-08](#E-13-08) | 间接覆盖 · [test/unit/GenerateProjection.test.ts L449](../../../test/unit/GenerateProjection.test.ts#L449)。测试区分一个成功和一个被拒的提交，不包含只有文字、没有任何工具结果的完整会话。 |

继续阅读　[模型与 Agent 执行的文件依赖](../13/file-dependencies.md) · [知识生产调度](../10/README.md) · [全量首扫](../11/README.md) · [候选、审核与发布](../14/README.md) · [取消、中断与恢复](../19/README.md)
