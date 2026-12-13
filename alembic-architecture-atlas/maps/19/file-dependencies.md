---
{
  "id": "19-files",
  "title": "取消、中断与恢复的文件依赖",
  "question": "取消、中断与恢复的文件依赖",
  "diagramId": "F-19",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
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
    "19"
  ]
}
---

# 取消、中断与恢复的文件依赖

**从 jobs.ts 和 DaemonJobRunner.ts 两侧找到同一个错误分类函数。** 一处负责组织 API 响应，另一处负责把会话结局写回任务。

页面显示 completed，却还有失败维度时，优先看两处是否都拿到了正数完成计数。

<!-- diagram -->

## 图中术语

**错误分类**把会话的错误状态映射为任务状态。**响应投影**是路由将存储记录与可用会话组合成的对外表示。

## 沿导入核对使用位置

对照[路由的错误分类](#I-f08b63008a9a)与[后台的错误分类](#I-c711d5a1f38a)。两处共享同一函数，但一处生成展示结果，另一处决定保存的任务状态。

先选 `bootstrapStatusClassification.ts` 并看上游。找出任务执行器和 HTTP 路由的使用行。再从执行器追到 `RecipePipelineFacade.ts`，核对工作流返回后何时还会等待会话。

取消路径还通过容器按名获取 `generateTaskManager`。需要阅读取消匹配会话的任务状态变化时，请回到[任务终态](../19/README.md)使用业务证据表。

## 取消时谁有权保留原状态？

任务路由和后台执行器都引用错误分类函数。后台把结果写回存储，HTTP 还要把已存状态和会话材料投影为响应。只在其中一处看到 completed，无法证明另一处也改写了状态。

任务管理器通过容器按名取得。完成通知通过事件总线送达，监听器先比会话编号。沿[迟到事件的回环](../19/README.md)可继续查已取消状态如何保留。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-19。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-67c891ba1616"></a>I-67c891ba1616 | 静态 · ../../recipe-pipeline/RecipePipelineFacade.js | [lib/daemon/jobs/DaemonJobRunner.ts L12](../../../lib/daemon/jobs/DaemonJobRunner.ts#L12) | 未覆盖，仅验证导入语法 |
| <a id="I-924d7b80289a"></a>I-924d7b80289a | 类型 · ../observability/JobProcessEventRecorder.js | [lib/daemon/jobs/DaemonJobRunner.ts L14](../../../lib/daemon/jobs/DaemonJobRunner.ts#L14) | 未覆盖，仅验证导入语法 |
| <a id="I-c711d5a1f38a"></a>I-c711d5a1f38a | 静态 · ./bootstrapStatusClassification.js | [lib/daemon/jobs/DaemonJobRunner.ts L16](../../../lib/daemon/jobs/DaemonJobRunner.ts#L16) | 未覆盖，仅验证导入语法 |
| <a id="I-fdd990ee0701"></a>I-fdd990ee0701 | 静态 · ./DaemonJobServices.js | [lib/daemon/jobs/DaemonJobRunner.ts L17](../../../lib/daemon/jobs/DaemonJobRunner.ts#L17) | 未覆盖，仅验证导入语法 |
| <a id="I-1f739aaa1867"></a>I-1f739aaa1867 | 再导出 · ./DaemonJobServices.js | [lib/daemon/jobs/DaemonJobRunner.ts L38](../../../lib/daemon/jobs/DaemonJobRunner.ts#L38) | 未覆盖，仅验证导入语法 |
| <a id="I-5decce8762fb"></a>I-5decce8762fb | 静态 · ../observability/JobProcessEventRecorder.js | [lib/daemon/jobs/DaemonJobServices.ts L6](../../../lib/daemon/jobs/DaemonJobServices.ts#L6) | 未覆盖，仅验证导入语法 |
| <a id="I-f08b63008a9a"></a>I-f08b63008a9a | 静态 · ../../daemon/jobs/bootstrapStatusClassification.js | [lib/http/routes/jobs.ts L23](../../../lib/http/routes/jobs.ts#L23) | 未覆盖，仅验证导入语法 |
| <a id="I-076329cbf72d"></a>I-076329cbf72d | 静态 · ../../daemon/jobs/DaemonJobRunner.js | [lib/http/routes/jobs.ts L24](../../../lib/http/routes/jobs.ts#L24) | 未覆盖，仅验证导入语法 |

继续阅读　[取消、中断与恢复](../19/README.md)
