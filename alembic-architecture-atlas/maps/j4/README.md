---
{
  "id": "j4",
  "title": "网页请求如何抵达服务",
  "question": "网页发出首扫请求后，该沿哪个编号追踪？",
  "diagramId": "G-j4",
  "viewType": "运行时序",
  "truthKind": "教学推演 · 生产路径与夹具分列",
  "reviewDepth": "关键路径与分支逐条复核",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/http/HttpServer.ts",
    "lib/http/routes/jobs.ts",
    "lib/http/middleware/validate.ts",
    "lib/daemon/jobs/DaemonJobRunner.ts",
    "lib/daemon/observability/JobProcessEventRecorder.ts",
    "lib/daemon/observability/JobDisplaySnapshotStore.ts"
  ],
  "schemaPaths": [
    "lib/http/routes/jobs.ts"
  ],
  "testPaths": [
    "test/integration/ValidateMiddleware.test.ts",
    "test/unit/JobsRoute.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "运行时序所引路径或导入变化"
  ],
  "sourceFingerprint": "e9cf39be33e39a9cb6c719cca570eb1ba7cb3a22844ae9996e3f499e451715cf",
  "related": [
    "07",
    "08",
    "10",
    "19"
  ]
}
---

# 网页发出首扫请求后，该沿哪个编号追踪？

**先保存 jobId 和它对应的服务地址。** 首扫受理后，页面需要分别回答三个问题。工作结束了吗？刚才发生了什么？哪些过程材料还能回读？

假设收到了受理响应，进度显示到一半时浏览器断线。下图从后端契约推演一次重连后的查询顺序。没有假定前端组件一定按这个顺序发请求。

<!-- diagram -->

## 图中术语

**jobId** 定位后台任务。**bootstrapSessionId** 用于关联分析会话。**进度**是服务端将任务与会话信息组合后得到的视图。

## 正常路径与成功判据

| 从返回体取哪个地址 | 看哪些内容 | 容易误读的地方 |
|---|---|---|
| statusUrl | status、progress 和 summary | compact 为真时响应会省略 result |
| eventsUrl | 当前任务的近期可见事件 | 只取游标之后的最近若干项 |
| displaySnapshotUrl | persisted、validation 和 evidenceIncomplete | 缺少文件时可能补建，格式合格也可能缺证 |

[状态组装](#E-J4-06)优先比对已有会话编号。未绑定编号的运行中首扫还可用时间范围匹配实时会话。无法匹配时先读结果中的 finalSession，再看 bootstrapSession。分析会话编号不能直接用作任务查询编号。

## 异常与恢复

遇到 404 时先核对任务编号与当前服务所属项目。若能看到进度但没有 result，先检查是否请求了 compact。若快照没有落盘，查看缺失原因和仍可查询的任务记录，避免将重发首扫当成刷新页面。

## 设计取舍与职责边界

后台任务、事件列表和磁盘快照各有自己的保留方式。网页进入断线恢复后，先以任务查询核实当前状态，再决定是否需要[补查事件和快照](../08/README.md)。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-j4。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-J4-01"></a>E-J4-01 | 网页端 → HTTP 路由 · 提交分析 | [lib/http/HttpServer.ts L255](../../../lib/http/HttpServer.ts#L255) · [lib/http/routes/jobs.ts L289](../../../lib/http/routes/jobs.ts#L289) · [lib/http/middleware/validate.ts L28](../../../lib/http/middleware/validate.ts#L28) | 间接覆盖 [test/integration/ValidateMiddleware.test.ts L90](../../../test/integration/ValidateMiddleware.test.ts#L90) 用例验证通用中间件的无效输入响应，没有实际从前端发请求。 |
| <a id="E-J4-02"></a>E-J4-02 | HTTP 路由 → 作业队列 · 建立编号 | [lib/http/routes/jobs.ts L293](../../../lib/http/routes/jobs.ts#L293) · [lib/daemon/jobs/DaemonJobRunner.ts L62](../../../lib/daemon/jobs/DaemonJobRunner.ts#L62) · [lib/daemon/jobs/DaemonJobRunner.ts L110](../../../lib/daemon/jobs/DaemonJobRunner.ts#L110) | 未覆盖  没有对真实网页提交到后台受理的完整交接做断言。 |
| <a id="E-J4-03"></a>E-J4-03 | HTTP 路由 → 网页端 · 返回查询入口 | [lib/http/routes/jobs.ts L301](../../../lib/http/routes/jobs.ts#L301) · [lib/http/routes/jobs.ts L350](../../../lib/http/routes/jobs.ts#L350) | 间接覆盖 [test/unit/JobsRoute.test.ts L32](../../../test/unit/JobsRoute.test.ts#L32) 快照链接有精确断言，不能代替 HTTP 202 响应的完整校验。 |
| <a id="E-J4-04"></a>E-J4-04 | 网页端 → HTTP 路由 · 查任务状态 | [lib/http/routes/jobs.ts L268](../../../lib/http/routes/jobs.ts#L268) · [lib/http/routes/jobs.ts L460](../../../lib/http/routes/jobs.ts#L460) · [lib/http/routes/jobs.ts L499](../../../lib/http/routes/jobs.ts#L499) | 间接覆盖 [test/unit/JobsRoute.test.ts L577](../../../test/unit/JobsRoute.test.ts#L577) 断言紧凑响应去掉 result，未向实际网页发送请求。 |
| <a id="E-J4-06"></a>E-J4-06 | HTTP 路由 → 网页端 · 返回进度 | [lib/http/routes/jobs.ts L516](../../../lib/http/routes/jobs.ts#L516) · [lib/http/routes/jobs.ts L982](../../../lib/http/routes/jobs.ts#L982) · [lib/http/routes/jobs.ts L550](../../../lib/http/routes/jobs.ts#L550) | 直接覆盖 [test/unit/JobsRoute.test.ts L398](../../../test/unit/JobsRoute.test.ts#L398) 同编号的运行中会话被装配进任务响应，进度含活动维度及 40%。 |
| <a id="E-J4-07"></a>E-J4-07 | 网页端 → HTTP 路由 · 取近期事件 | [lib/http/routes/jobs.ts L202](../../../lib/http/routes/jobs.ts#L202) · [lib/daemon/observability/JobProcessEventRecorder.ts L126](../../../lib/daemon/observability/JobProcessEventRecorder.ts#L126) | 间接覆盖 [test/unit/JobsRoute.test.ts L78](../../../test/unit/JobsRoute.test.ts#L78) 视图构造器在游标后一条事件的夹具中返回第二项，未测试网络重连。 |
| <a id="E-J4-08"></a>E-J4-08 | 网页端 → HTTP 路由 · 核查快照 | [lib/http/routes/jobs.ts L225](../../../lib/http/routes/jobs.ts#L225) | 间接覆盖 [test/unit/JobsRoute.test.ts L32](../../../test/unit/JobsRoute.test.ts#L32) 路径有测试，浏览器是否实际访问该路径未核实。 |
| <a id="E-J4-05"></a>E-J4-05 | HTTP 路由 → 快照存储 · 查询或补建 | [lib/http/routes/jobs.ts L399](../../../lib/http/routes/jobs.ts#L399) · [lib/daemon/observability/JobDisplaySnapshotStore.ts L85](../../../lib/daemon/observability/JobDisplaySnapshotStore.ts#L85) | 直接覆盖 [test/unit/JobsRoute.test.ts L169](../../../test/unit/JobsRoute.test.ts#L169) 以保留事件为输入，断言展示响应中的路径已经存在。 |

继续阅读　[HTTP 与网页托管](../07/README.md) · [实时通知与进度](../08/README.md) · [知识生产调度](../10/README.md) · [取消、中断与恢复](../19/README.md)
