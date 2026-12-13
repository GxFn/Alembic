---
{
  "id": "19",
  "title": "取消、中断与恢复",
  "question": "任务取消后，迟到的分析结果还能把它改回成功吗？",
  "diagramId": "G-19",
  "viewType": "生命周期",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/daemon/jobs/DaemonJobRunner.ts",
    "lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts",
    "lib/daemon/jobs/bootstrapStatusClassification.ts",
    "bin/daemon-server.ts",
    "lib/http/routes/jobs.ts",
    "lib/daemon/jobs/DaemonJobServices.ts",
    "lib/recipe-pipeline/RecipePipelineFacade.ts",
    "lib/daemon/observability/JobProcessEventRecorder.ts"
  ],
  "schemaPaths": [
    "lib/daemon/jobs/DaemonJobWorkflowTypes.ts",
    "lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts",
    "lib/daemon/jobs/bootstrapStatusClassification.ts",
    "lib/http/routes/jobs.ts"
  ],
  "testPaths": [
    "test/unit/DaemonJobRunnerPlanGate.test.ts",
    "test/unit/BootstrapStatusClassification.test.ts",
    "test/unit/DaemonJobRunner.test.ts",
    "test/unit/JobsRoute.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "生命周期所引路径或导入变化"
  ],
  "sourceFingerprint": "7a3a55359ec828f88a19746188cd643474ed133cfdce740a9fc5a232b4eb24f3",
  "related": [
    "06",
    "08",
    "13",
    "22"
  ]
}
---

# 任务取消后，迟到的分析结果还能把它改回成功吗？

**已经取消的任务不会被迟到的会话完成通知改回成功。** 会话收尾先重新读取任务记录，发现已有终态就返回。HTTP 在组装响应时也会保留已取消状态。

想象一次分析共有 14 个维度。5 个完成后，你取消了余下 9 个。网页可能显示 100%，任务状态却是 `cancelled`。此时每个维度都有了结局，只有其中 5 个算成功。

图中的「跟踪会话」仍然处于 `running`。沿「已取消」的回环可查看[迟到结果的保护条件](#E-19-10)。

<!-- diagram -->

## 图中术语

**Job** 是服务端保存的任务记录。**会话**聚合一轮分析结果。**维度任务**是一类具体问题的工作单元。**终态**在这里指 completed、failed 和 cancelled。

## 正常路径与成功判据

生产入口返回后，执行器有两个选择。若返回有效会话编号并且对应分析仍在运行，[记录会话编号](#E-19-05)并继续跟踪。注册监听前会先读一次当前状态，以便处理恰好已经结束的会话。其余正常返回的结果直接走[同步完成](#E-19-09)路径。

对于已关联会话，先检查中止和用户取消标记，再看报错情况。重点区分以下三种输出。

| 会话结果 | 后台任务 | 读者还要核对 |
|---|---|---|
| 正常完成 | completed | 哪些条目已写入 |
| completed_with_errors 且完成数大于零 | completed | 哪几个维度失败、已有多少有效提交 |
| completed_with_errors 且完成数为零或缺失，或明确 failed | failed | 失败原因及已有产物 |

[部分成功的分类测试](#E-19-06)只检查维度完成数，不能推出生成了几条候选。两项指标分别计量。

## 异常与恢复

**主动取消。** 当请求命中当前会话时，[运行中的取消](#E-19-03)会将未完成项标成 cancelled，并发送中断信号。若会话已结束但仍在收尾，则改为记录用户取消。迟到的完成通知受[终态保护](#E-19-10)约束。

**没有匹配会话。** 执行器请求存储取消。重扫还有[释放项目会话、闭合轮次](#E-19-08)的专用清理。不能据存储结果断言另一个模型调用也收到了中断信号。

**服务中断。** 关闭和重启可使遗留工作转为 failed。先按原编号核对快照、条目和存储状态。普通分析是否另开任务需按已有结果决定。只有[严格生产](../22/README.md)使用它的专用日志和公开路由检查。

## 设计取舍与职责边界

状态和进度的来源不同。HTTP 优先使用会话给出的进度，缺失时按完成、失败与取消数之和除以总数估算。任务完成与条目发布也属于不同步骤。读到 100% 后应继续看结果分类。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-19。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-19-01"></a>E-19-01 | 已排队 → 执行中 · 标记运行 | [lib/daemon/jobs/DaemonJobRunner.ts L62](../../../lib/daemon/jobs/DaemonJobRunner.ts#L62) · [lib/daemon/jobs/DaemonJobRunner.ts L124](../../../lib/daemon/jobs/DaemonJobRunner.ts#L124) | 间接覆盖 [test/unit/DaemonJobRunnerPlanGate.test.ts L369](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L369) 集成替身用例检查会话关联后的 running。缺少工作记录的路径以代码为准。 |
| <a id="E-19-05"></a>E-19-05 | 执行中 → 跟踪会话 · 关联运行中的会话 | [lib/daemon/jobs/DaemonJobRunner.ts L168](../../../lib/daemon/jobs/DaemonJobRunner.ts#L168) · [lib/daemon/jobs/DaemonJobRunner.ts L198](../../../lib/daemon/jobs/DaemonJobRunner.ts#L198) · [lib/daemon/jobs/DaemonJobRunner.ts L1073](../../../lib/daemon/jobs/DaemonJobRunner.ts#L1073) · [lib/daemon/jobs/DaemonJobRunner.ts L901](../../../lib/daemon/jobs/DaemonJobRunner.ts#L901) | 直接覆盖 [test/unit/DaemonJobRunnerPlanGate.test.ts L369](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L369) 模拟仍在运行的重扫会话，直接断言任务保留编号和 running 状态。 |
| <a id="E-19-02"></a>E-19-02 | 跟踪会话 → 完成 · 正常完成 | [lib/daemon/jobs/DaemonJobRunner.ts L935](../../../lib/daemon/jobs/DaemonJobRunner.ts#L935) · [lib/daemon/jobs/DaemonJobRunner.ts L1006](../../../lib/daemon/jobs/DaemonJobRunner.ts#L1006) · [lib/daemon/jobs/DaemonJobRunner.ts L1038](../../../lib/daemon/jobs/DaemonJobRunner.ts#L1038) | 直接覆盖 [test/unit/DaemonJobRunnerPlanGate.test.ts L409](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L409) 模拟完成通知后，检查任务记录为 completed 且 finalSession 中有一个成功维度。 |
| <a id="E-19-06"></a>E-19-06 | 跟踪会话 → 完成 · 部分成功 | [lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts L615](../../../lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts#L615) · [lib/daemon/jobs/DaemonJobRunner.ts L1038](../../../lib/daemon/jobs/DaemonJobRunner.ts#L1038) · [lib/daemon/jobs/bootstrapStatusClassification.ts L18](../../../lib/daemon/jobs/bootstrapStatusClassification.ts#L18) | 直接覆盖 [test/unit/BootstrapStatusClassification.test.ts L14](../../../test/unit/BootstrapStatusClassification.test.ts#L14) 分类器收到带错误完成和 14 项成功时，断言返回 completed。 |
| <a id="E-19-07"></a>E-19-07 | 跟踪会话 → 失败 · 零成功或硬失败 | [lib/daemon/jobs/DaemonJobRunner.ts L1038](../../../lib/daemon/jobs/DaemonJobRunner.ts#L1038) · [lib/daemon/jobs/bootstrapStatusClassification.ts L18](../../../lib/daemon/jobs/bootstrapStatusClassification.ts#L18) · [lib/daemon/jobs/DaemonJobRunner.ts L979](../../../lib/daemon/jobs/DaemonJobRunner.ts#L979) | 直接覆盖 [test/unit/BootstrapStatusClassification.test.ts L20](../../../test/unit/BootstrapStatusClassification.test.ts#L20) 分类器收到 completed_with_errors 且成功数为 0 时断言 failed。缺失值由同文件另一用例覆盖。 |
| <a id="E-19-03"></a>E-19-03 | 跟踪会话 → 已取消 · 取消匹配会话 | [lib/daemon/jobs/DaemonJobRunner.ts L352](../../../lib/daemon/jobs/DaemonJobRunner.ts#L352) · [lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts L315](../../../lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts#L315) · [lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts L413](../../../lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts#L413) · [lib/daemon/jobs/DaemonJobRunner.ts L943](../../../lib/daemon/jobs/DaemonJobRunner.ts#L943) | 直接覆盖 [test/unit/DaemonJobRunner.test.ts L219](../../../test/unit/DaemonJobRunner.test.ts#L219) 检查取消后的任务、会话与摘要，五项完成、九项取消、零项失败。 |
| <a id="E-19-08"></a>E-19-08 | 执行中 → 已取消 · 无匹配会话 | [lib/daemon/jobs/DaemonJobRunner.ts L382](../../../lib/daemon/jobs/DaemonJobRunner.ts#L382) · [lib/daemon/jobs/DaemonJobRunner.ts L415](../../../lib/daemon/jobs/DaemonJobRunner.ts#L415) · [lib/daemon/jobs/DaemonJobRunner.ts L455](../../../lib/daemon/jobs/DaemonJobRunner.ts#L455) · [lib/daemon/jobs/DaemonJobRunner.ts L478](../../../lib/daemon/jobs/DaemonJobRunner.ts#L478) · [lib/daemon/jobs/DaemonJobRunner.ts L554](../../../lib/daemon/jobs/DaemonJobRunner.ts#L554) | 直接覆盖 [test/unit/DaemonJobRunner.test.ts L315](../../../test/unit/DaemonJobRunner.test.ts#L315) 未关联当前生成会话的重扫夹具对覆盖账本写入的收尾参数做了断言，不代表每次清理都能成功。 |
| <a id="E-19-04"></a>E-19-04 | 执行中 → 失败 · 服务中断 | [bin/daemon-server.ts L94](../../../bin/daemon-server.ts#L94) · [bin/daemon-server.ts L201](../../../bin/daemon-server.ts#L201) · [lib/daemon/jobs/DaemonJobRunner.ts L572](../../../lib/daemon/jobs/DaemonJobRunner.ts#L572) | 直接覆盖 [test/unit/DaemonJobRunner.test.ts L145](../../../test/unit/DaemonJobRunner.test.ts#L145) 直接断言重启处理后的存储状态与 DAEMON_RESTARTED，关闭分支由生产代码核对。 |
| <a id="E-19-09"></a>E-19-09 | 执行中 → 完成 · 同步返回 | [lib/daemon/jobs/DaemonJobRunner.ts L168](../../../lib/daemon/jobs/DaemonJobRunner.ts#L168) · [lib/daemon/jobs/DaemonJobRunner.ts L198](../../../lib/daemon/jobs/DaemonJobRunner.ts#L198) · [lib/daemon/jobs/DaemonJobRunner.ts L250](../../../lib/daemon/jobs/DaemonJobRunner.ts#L250) | 间接覆盖 [test/unit/DaemonJobRunnerPlanGate.test.ts L454](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L454) 规划失败的替身用例验证了异常路径，未断言同步成功时的存储调用。 |
| <a id="E-19-10"></a>E-19-10 | 已取消 → 已取消 · 迟到结果不改状态 | [lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts L473](../../../lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts#L473) · [lib/daemon/jobs/DaemonJobRunner.ts L943](../../../lib/daemon/jobs/DaemonJobRunner.ts#L943) · [lib/daemon/jobs/DaemonJobRunner.ts L1060](../../../lib/daemon/jobs/DaemonJobRunner.ts#L1060) · [lib/http/routes/jobs.ts L624](../../../lib/http/routes/jobs.ts#L624) · [lib/http/routes/jobs.ts L576](../../../lib/http/routes/jobs.ts#L576) | 直接覆盖 [test/unit/JobsRoute.test.ts L524](../../../test/unit/JobsRoute.test.ts#L524) 用例设置持久状态已取消、晚到会话显示成功，直接断言响应仍为 cancelled。该用例检查 HTTP 投影。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 用户取消 · 会话编号匹配且仍在运行 | [E-19-01](#E-19-01) → [E-19-05](#E-19-05) → [E-19-03](#E-19-03) | 直接覆盖 · [test/unit/DaemonJobRunner.test.ts L219](../../../test/unit/DaemonJobRunner.test.ts#L219)。检查取消后的任务、会话与摘要，五项完成、九项取消、零项失败。 |
| 进程重启 · 旧任务仍登记为活动 | [E-19-04](#E-19-04) | 直接覆盖 · [test/unit/DaemonJobRunner.test.ts L145](../../../test/unit/DaemonJobRunner.test.ts#L145)。直接断言重启处理后的存储状态与 DAEMON_RESTARTED，关闭分支由生产代码核对。 |
| 收到迟到事件 · 已取消的任务收到完成通知 | [E-19-10](#E-19-10) | 直接覆盖 · [test/unit/JobsRoute.test.ts L524](../../../test/unit/JobsRoute.test.ts#L524)。用例设置持久状态已取消、晚到会话显示成功，直接断言响应仍为 cancelled。该用例检查 HTTP 投影。 |
| 会话不匹配 · 请求取消重扫，当前会话属于其他任务 | [E-19-01](#E-19-01) → [E-19-08](#E-19-08) | 直接覆盖 · [test/unit/DaemonJobRunner.test.ts L315](../../../test/unit/DaemonJobRunner.test.ts#L315)。未关联当前生成会话的重扫夹具对覆盖账本写入的收尾参数做了断言，不代表每次清理都能成功。 |
| 有成功项 · completed_with_errors 且成功数是 14 | [E-19-01](#E-19-01) → [E-19-05](#E-19-05) → [E-19-06](#E-19-06) | 直接覆盖 · [test/unit/BootstrapStatusClassification.test.ts L14](../../../test/unit/BootstrapStatusClassification.test.ts#L14)。分类器收到带错误完成和 14 项成功时，断言返回 completed。 |
| 零成功 · completed_with_errors 且成功数是 0 | [E-19-01](#E-19-01) → [E-19-05](#E-19-05) → [E-19-07](#E-19-07) | 直接覆盖 · [test/unit/BootstrapStatusClassification.test.ts L20](../../../test/unit/BootstrapStatusClassification.test.ts#L20)。分类器收到 completed_with_errors 且成功数为 0 时断言 failed。缺失值由同文件另一用例覆盖。 |
| 完成数缺失 · completed_with_errors，摘要没有可核实的成功数 | [E-19-01](#E-19-01) → [E-19-05](#E-19-05) → [E-19-07](#E-19-07) | 直接覆盖 · [test/unit/BootstrapStatusClassification.test.ts L26](../../../test/unit/BootstrapStatusClassification.test.ts#L26)。分类器在 completed_with_errors 下收到空完成数，断言结果为 failed。 |

继续阅读　[取消、中断与恢复的文件依赖](../19/file-dependencies.md) · [后台服务与退出](../06/README.md) · [实时通知与进度](../08/README.md) · [模型与 Agent 执行](../13/README.md) · [严格生产与公开切换](../22/README.md)
