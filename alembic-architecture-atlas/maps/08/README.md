---
{
  "id": "08",
  "title": "实时通知与进度",
  "question": "刷新网页以后还能找回哪些进度？",
  "diagramId": "G-08",
  "viewType": "数据流",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/daemon/observability/JobProcessEventRecorder.ts",
    "lib/injection/modules/InfraModule.ts",
    "lib/infrastructure/realtime/RealtimeService.ts",
    "lib/http/routes/jobs.ts",
    "lib/daemon/jobs/DaemonJobRunner.ts",
    "lib/daemon/observability/JobDisplaySnapshotStore.ts",
    "lib/daemon/jobs/DaemonJobServices.ts",
    "lib/http/HttpServer.ts"
  ],
  "schemaPaths": [
    "lib/daemon/observability/JobProcessEventRecorder.ts",
    "lib/daemon/observability/JobDisplaySnapshotStore.ts"
  ],
  "testPaths": [
    "test/unit/JobProcessEventRecorder.test.ts",
    "test/unit/RealtimeDeliveryContract.test.ts",
    "test/unit/JobsRoute.test.ts",
    "test/unit/DaemonJobRunner.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "数据流所引路径或导入变化"
  ],
  "sourceFingerprint": "68234f061ba2e3405a1a67e1287a6f5a3f08482d60ef65c7701a849b6901d010",
  "related": [
    "06",
    "07",
    "19"
  ]
}
---

# 刷新网页以后还能找回哪些进度？

**刚收到的通知、能翻看的历史和磁盘上的快照有不同保留规则。** 断线后应先查任务状态，再用事件游标补查。若进程已重启，优先核对展示快照及其缺失标记。

假设你离开时最后看到第 40 条消息。回来后只看到第 81 到 130 条。即使网络完全正常，也可能是查询默认只给了最新 50 条。图中每条箭头表示材料去向，订阅、广播和读取可以分开发生。

<!-- diagram -->

## 图中术语

**通知房间**是一组主动订阅的连接。**开发者视图**是允许对外显示的事件内容。**游标**指某个任务的已知序号。**快照**是服务端另外组织并保存的展示资料。

## 正常路径与成功判据

1. **想继续收新消息**，新建连接后主动加入 `notifications` 房间。服务端用 `job:process-event` 通知已订阅的连接，加入确认本身没有触发历史回放。
2. **想补看刚才的变化**，请求原任务的 events 接口，传入 `afterSequence` 和 `limit`。默认单任务最多保留 240 项，整个进程默认最多 2,400 项。HTTP 默认取 50 项。更早的记录可能因过滤或裁剪而不在响应中。
3. **想跨重启核对材料**，请求 display-snapshot 接口。可以读取已有文件时先返回该文件。若文件缺失且记录器尚有事件，这个 GET 处理器还会[补建并写回快照](#E-08-07)。默认文件位于任务数据根下的 `.asd/job-display-snapshots/<jobId>/snapshot.json`。

上述序号例子假设第 41 到 130 项都仍在内存、均可见且每项序号连续。[取最近项的代码](#E-08-04)会丢开结果中较早的 40 项。想尝试补查，应在同一游标上增加 limit，再核对保留范围。不能仅凭 nextSequence 推断历史无缺口。

## 异常与恢复

**没有可恢复材料时**，响应可以同时包含 `persisted: false`、`snapshotPath: null` 与 `validation.valid: true`。最后一个字段只表明格式合格。检查 [evidenceIncomplete](#E-08-08) 才知道缺了哪些材料。

**没有广播失败诊断时**，也不能保证消息送达。记录器能捕获回调抛出的异常，但 [InfraModule 注入的回调](#E-08-02) 还会自己捕获实时服务异常。即使没有错误回传，也要用任务编号复核。

## 设计取舍与职责边界

事件记录器先按保留策略写入内存，再单独尝试广播。快照由后台执行器独立刷新。收到通知并不承诺磁盘同步完成，快照存在也不能证明所有历史事件都保留了下来。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-08。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-08-01"></a>E-08-01 | 事件记录器 → 内存列表 · 保留近期事件 | [lib/daemon/observability/JobProcessEventRecorder.ts L14](../../../lib/daemon/observability/JobProcessEventRecorder.ts#L14) · [lib/daemon/observability/JobProcessEventRecorder.ts L77](../../../lib/daemon/observability/JobProcessEventRecorder.ts#L77) · [lib/daemon/observability/JobProcessEventRecorder.ts L164](../../../lib/daemon/observability/JobProcessEventRecorder.ts#L164) · [lib/daemon/observability/JobProcessEventRecorder.ts L227](../../../lib/daemon/observability/JobProcessEventRecorder.ts#L227) | 直接覆盖 [test/unit/JobProcessEventRecorder.test.ts L67](../../../test/unit/JobProcessEventRecorder.test.ts#L67) 把容量设为两项后依次记录三项，内部列表只保留后两项。该断言只针对单任务上限。 |
| <a id="E-08-02"></a>E-08-02 | 事件记录器 → 通知房间 · 广播可见内容 | [lib/daemon/observability/JobProcessEventRecorder.ts L103](../../../lib/daemon/observability/JobProcessEventRecorder.ts#L103) · [lib/daemon/observability/JobProcessEventRecorder.ts L175](../../../lib/daemon/observability/JobProcessEventRecorder.ts#L175) · [lib/injection/modules/InfraModule.ts L96](../../../lib/injection/modules/InfraModule.ts#L96) · [lib/infrastructure/realtime/RealtimeService.ts L138](../../../lib/infrastructure/realtime/RealtimeService.ts#L138) | 间接覆盖 [test/unit/JobProcessEventRecorder.test.ts L39](../../../test/unit/JobProcessEventRecorder.test.ts#L39) 断言回调收到事件编号、任务编号和内容，未经过真实 Socket.IO 客户端。 |
| <a id="E-08-03"></a>E-08-03 | 订阅连接 → 通知房间 · 申请加入 | [lib/infrastructure/realtime/RealtimeService.ts L27](../../../lib/infrastructure/realtime/RealtimeService.ts#L27) | 直接覆盖 [test/unit/RealtimeDeliveryContract.test.ts L54](../../../test/unit/RealtimeDeliveryContract.test.ts#L54) 模拟连接触发加入信号，断言服务端调用 join 并指定 notifications。 |
| <a id="E-08-04"></a>E-08-04 | 内存列表 → 事件接口 · 按序号取最近项 | [lib/daemon/observability/JobProcessEventRecorder.ts L126](../../../lib/daemon/observability/JobProcessEventRecorder.ts#L126) · [lib/http/routes/jobs.ts L202](../../../lib/http/routes/jobs.ts#L202) · [lib/http/routes/jobs.ts L378](../../../lib/http/routes/jobs.ts#L378) · [lib/http/routes/jobs.ts L1091](../../../lib/http/routes/jobs.ts#L1091) | 直接覆盖 [test/unit/JobsRoute.test.ts L78](../../../test/unit/JobsRoute.test.ts#L78) 夹具写入两项，用 afterSequence 等于 1 查询，只得到序号 2 的开发者视图。截取末尾的行为以实现为准。 |
| <a id="E-08-06"></a>E-08-06 | 内存列表 → 快照文件 · 尝试刷新快照 | [lib/daemon/jobs/DaemonJobRunner.ts L593](../../../lib/daemon/jobs/DaemonJobRunner.ts#L593) · [lib/daemon/observability/JobDisplaySnapshotStore.ts L85](../../../lib/daemon/observability/JobDisplaySnapshotStore.ts#L85) · [lib/daemon/observability/JobDisplaySnapshotStore.ts L148](../../../lib/daemon/observability/JobDisplaySnapshotStore.ts#L148) | 直接覆盖 [test/unit/DaemonJobRunner.test.ts L629](../../../test/unit/DaemonJobRunner.test.ts#L629) 用例读回持久快照中的来源引用。未用该断言证明每次刷新都成功。 |
| <a id="E-08-05"></a>E-08-05 | 快照文件 → 快照接口 · 优先读取文件 | [lib/daemon/observability/JobDisplaySnapshotStore.ts L26](../../../lib/daemon/observability/JobDisplaySnapshotStore.ts#L26) · [lib/daemon/observability/JobDisplaySnapshotStore.ts L64](../../../lib/daemon/observability/JobDisplaySnapshotStore.ts#L64) · [lib/daemon/observability/JobDisplaySnapshotStore.ts L209](../../../lib/daemon/observability/JobDisplaySnapshotStore.ts#L209) · [lib/http/routes/jobs.ts L399](../../../lib/http/routes/jobs.ts#L399) | 直接覆盖 [test/unit/JobsRoute.test.ts L227](../../../test/unit/JobsRoute.test.ts#L227) 分别指定容器根和任务根后，按任务读取的校验和与返回内容一致。 |
| <a id="E-08-07"></a>E-08-07 | 内存列表 → 快照接口 · 缺文件时补建 | [lib/http/routes/jobs.ts L414](../../../lib/http/routes/jobs.ts#L414) · [lib/daemon/observability/JobDisplaySnapshotStore.ts L90](../../../lib/daemon/observability/JobDisplaySnapshotStore.ts#L90) | 直接覆盖 [test/unit/JobsRoute.test.ts L169](../../../test/unit/JobsRoute.test.ts#L169) 调用展示响应函数后，断言返回的快照路径真实存在。 |
| <a id="E-08-08"></a>E-08-08 | 任务记录 → 快照接口 · 仅返回缺证说明 | [lib/daemon/observability/JobDisplaySnapshotStore.ts L172](../../../lib/daemon/observability/JobDisplaySnapshotStore.ts#L172) · [lib/http/routes/jobs.ts L431](../../../lib/http/routes/jobs.ts#L431) | 直接覆盖 [test/unit/JobsRoute.test.ts L250](../../../test/unit/JobsRoute.test.ts#L250) 用例直接检查 evidenceIncomplete 的事件缺失原因，标记与格式校验可以同时成立。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 只有推送 · 浏览器刚收到一条过程事件 | [E-08-02](#E-08-02) | 间接覆盖 · [test/unit/JobProcessEventRecorder.test.ts L39](../../../test/unit/JobProcessEventRecorder.test.ts#L39)。断言回调收到事件编号、任务编号和内容，未经过真实 Socket.IO 客户端。 |
| 没有可持久化事件 · 既没有可读快照，也没有保留事件 | [E-08-08](#E-08-08) | 直接覆盖 · [test/unit/JobsRoute.test.ts L250](../../../test/unit/JobsRoute.test.ts#L250)。用例直接检查 evidenceIncomplete 的事件缺失原因，标记与格式校验可以同时成立。 |
| 文件缺失，事件仍在 · 任务记录仍在，记录器里有保留事件 | [E-08-07](#E-08-07) | 直接覆盖 · [test/unit/JobsRoute.test.ts L169](../../../test/unit/JobsRoute.test.ts#L169)。调用展示响应函数后，断言返回的快照路径真实存在。 |
| 事件跨页 · 已知游标后有 90 条可见记录，默认只取 50 条 | [E-08-04](#E-08-04) | 仅源码 · 未找到该条件的专门断言。游标之后还要截取最后 limit 项，未找到验证溢出页全部被补回的断言。 |

继续阅读　[实时通知与进度的文件依赖](../08/file-dependencies.md) · [后台服务与退出](../06/README.md) · [HTTP 与网页托管](../07/README.md) · [取消、中断与恢复](../19/README.md)
