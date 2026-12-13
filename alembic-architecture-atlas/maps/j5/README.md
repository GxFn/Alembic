---
{
  "id": "j5",
  "title": "一次分析中断后",
  "question": "分析中断时，哪些候选仍值得回查？",
  "diagramId": "G-j5",
  "viewType": "恢复决策",
  "truthKind": "教学推演 · 生产路径与夹具分列",
  "reviewDepth": "关键路径与分支逐条复核",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/recipe-pipeline/generate/execution/AgentRunProjections.ts",
    "lib/recipe-pipeline/generate/execution/consumers/DimensionResultConsumer.ts",
    "lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts",
    "lib/recipe-pipeline/generate/execution/SessionExecutionBuilder.ts",
    "lib/daemon/jobs/DaemonJobRunner.ts",
    "lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts",
    "lib/recipe-pipeline/generate/execution/AiDimensionFinalizer.ts",
    "bin/daemon-server.ts"
  ],
  "schemaPaths": [
    "lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts"
  ],
  "testPaths": [
    "test/unit/GenerateProjection.test.ts",
    "test/unit/GenerateDimensionConsumer.test.ts",
    "test/unit/DaemonJobRunner.test.ts",
    "test/unit/AiDimensionFinalizer.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "恢复决策所引路径或导入变化"
  ],
  "sourceFingerprint": "2aea099d0245db7e4286c0500f771ef6c296b45b1cd68da490e14d8c8aedfcbe",
  "related": [
    "13",
    "19",
    "22"
  ]
}
---

# 分析中断时，哪些候选仍值得回查？

**先确认失败的是哪一步。** 在已成功提交候选后，生产阶段的总结超时可以按特定条件继续记账。主动取消和进程重启走另外的状态转换。

网络维度报告超时，却已经出现一条候选。直接再次发起同样的分析可能产生重复工作。先找提交工具的结果、超时发生的阶段以及原任务编号。

<!-- diagram -->

## 图中术语

**生产阶段**指 Agent 提交候选的步骤。**超时恢复**保留已经发生的成功提交。**取消**停止尚未结束的任务，不能自动撤销已完成写入。

## 正常路径与成功判据

**按五个条件判断。** 执行问题归类为 timeout，该维度需要候选，成功提交数大于零，存在生产阶段输出，且诊断中的超时阶段未指定或包含 produce。五项同时满足，结果消费者才保留已有有效候选。

通过后还需核对提交来源和条目回执。来源提取从成功工具调用读取文件引用。若只剩汇总计数，先回读知识库中对应的编号，不能从数字推断已发布。

## 异常与恢复

若已明确是[分析阶段超时](#E-J5-05)，即使带着生产结果和一次成功计数，也不满足上述例外。主动取消时，后台执行器先匹配会话编号，中止仍在执行的任务；若匹配会话已经结束了维度填充，则标记取消，通知仍在运行的收尾步骤。

旧进程被重启后，新进程把残留活动任务标为失败。若原任务已到终态，后来的会话收尾不会覆盖它。先审阅已写内容和快照，再决定是否另建任务。

## 设计取舍与职责边界

这里的恢复只处理已有输出，不等于重新运行模型。严格生产另有日志和公开路由的核对流程，应按其阶段判断恢复范围。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-j5。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-J5-01"></a>E-J5-01 | 中断线索 → 超时判定 · 满足五项条件 | [lib/recipe-pipeline/generate/execution/AgentRunProjections.ts L101](../../../lib/recipe-pipeline/generate/execution/AgentRunProjections.ts#L101) · [lib/recipe-pipeline/generate/execution/consumers/DimensionResultConsumer.ts L115](../../../lib/recipe-pipeline/generate/execution/consumers/DimensionResultConsumer.ts#L115) | 直接覆盖 [test/unit/GenerateProjection.test.ts L543](../../../test/unit/GenerateProjection.test.ts#L543) 生产总结超时且已有一次成功提交的夹具通过恢复判定。 |
| <a id="E-J5-02"></a>E-J5-02 | 超时判定 → 保留提交 · 按有效来源记账 | [lib/recipe-pipeline/generate/execution/consumers/DimensionResultConsumer.ts L124](../../../lib/recipe-pipeline/generate/execution/consumers/DimensionResultConsumer.ts#L124) · [lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts L49](../../../lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts#L49) · [lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts L142](../../../lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts#L142) | 直接覆盖 [test/unit/GenerateDimensionConsumer.test.ts L131](../../../test/unit/GenerateDimensionConsumer.test.ts#L131) 明确断言恢复标志为真、有效候选数为一且运行问题已清除。 |
| <a id="E-J5-05"></a>E-J5-05 | 超时判定 → 不满足例外 · 分析阶段超时 | [lib/recipe-pipeline/generate/execution/AgentRunProjections.ts L111](../../../lib/recipe-pipeline/generate/execution/AgentRunProjections.ts#L111) · [lib/recipe-pipeline/generate/execution/SessionExecutionBuilder.ts L165](../../../lib/recipe-pipeline/generate/execution/SessionExecutionBuilder.ts#L165) | 直接覆盖 [test/unit/GenerateProjection.test.ts L551](../../../test/unit/GenerateProjection.test.ts#L551) 对只标记分析阶段超时的输入，断言恢复判定为假。 |
| <a id="E-J5-03"></a>E-J5-03 | 中断线索 → 主动取消 · 匹配会话 | [lib/daemon/jobs/DaemonJobRunner.ts L352](../../../lib/daemon/jobs/DaemonJobRunner.ts#L352) · [lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts L315](../../../lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts#L315) | 直接覆盖 [test/unit/DaemonJobRunner.test.ts L219](../../../test/unit/DaemonJobRunner.test.ts#L219) 后台任务为 cancelled，会话为 aborted，仍保留五项完成。 |
| <a id="E-J5-06"></a>E-J5-06 | 主动取消 → 收尾中止信号 · 维度已结束 | [lib/daemon/jobs/DaemonJobRunner.ts L359](../../../lib/daemon/jobs/DaemonJobRunner.ts#L359) · [lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts L396](../../../lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts#L396) · [lib/recipe-pipeline/generate/execution/AiDimensionFinalizer.ts L152](../../../lib/recipe-pipeline/generate/execution/AiDimensionFinalizer.ts#L152) | 间接覆盖 [test/unit/AiDimensionFinalizer.test.ts L116](../../../test/unit/AiDimensionFinalizer.test.ts#L116) 只验证收尾检查会返回中止，未验证所有收尾副作用都撤销。 |
| <a id="E-J5-04"></a>E-J5-04 | 中断线索 → 旧任务失败 · 进程重启 | [bin/daemon-server.ts L94](../../../bin/daemon-server.ts#L94) · [lib/daemon/jobs/DaemonJobRunner.ts L572](../../../lib/daemon/jobs/DaemonJobRunner.ts#L572) · [lib/daemon/jobs/DaemonJobRunner.ts L943](../../../lib/daemon/jobs/DaemonJobRunner.ts#L943) | 直接覆盖 [test/unit/DaemonJobRunner.test.ts L145](../../../test/unit/DaemonJobRunner.test.ts#L145) 直接检查旧任务为失败且错误码为 DAEMON_RESTARTED。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 生产阶段 · 需要候选，已有成功数和生产输出，超时诊断含 produce | [E-J5-01](#E-J5-01) | 直接覆盖 · [test/unit/GenerateProjection.test.ts L543](../../../test/unit/GenerateProjection.test.ts#L543)。生产总结超时且已有一次成功提交的夹具通过恢复判定。 |
| 分析阶段 · 其他条件相同，但只列出 analyze 超时 | [E-J5-01](#E-J5-01) → [E-J5-05](#E-J5-05) | 直接覆盖 · [test/unit/GenerateProjection.test.ts L551](../../../test/unit/GenerateProjection.test.ts#L551)。对只标记分析阶段超时的输入，断言恢复判定为假。 |
| 没有成功提交 · 存在生产输出但没有成功的提交 | [E-J5-01](#E-J5-01) · 不满足超时例外 | 仅源码 · 未找到该条件的专门断言。收集器要求成功数量大于零。正例中有一次成功，不能把正例用于零成功分支。 |

继续阅读　[模型与 Agent 执行](../13/README.md) · [取消、中断与恢复](../19/README.md) · [严格生产与公开切换](../22/README.md)
