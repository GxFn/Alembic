---
{
  "id": "08-files",
  "title": "实时通知与进度的文件依赖",
  "question": "实时通知与进度的文件依赖",
  "diagramId": "F-08",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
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
    "08"
  ]
}
---

# 实时通知与进度的文件依赖

**从 InfraModule.ts 找到装配位置，再沿三条路径查进度。** 该模块同时构造事件记录器、展示快照存储，并提供调用实时服务的回调。

网页只显示旧进度时，先区分订阅没有更新、事件列表已裁剪，还是快照材料缺失。三者来自不同文件。

<!-- diagram -->

## 图中术语

**静态导入**可在模块加载时形成依赖。**类型导入**只约束 TypeScript 形状。**回调**由容器把实际操作传给使用者。

## 沿导入核对使用位置

比较[事件记录器](#I-12d2de973172)、[实时通知回调](#I-07190db1ae93)和[展示快照存储](#I-454530fdeb48)的构造位置。进程内保留、广播和写盘有不同的成功条件。

先看 InfraModule.ts 对 JobProcessEventRecorder.ts 和 RealtimeService.ts 的引用。记录器调用的是注入回调。RealtimeService.ts 对记录器的反向类型引用只用于描述载荷。

再沿 HttpServer.ts → jobs.ts 找到两个 GET 入口。事件查询通过记录器取最近结果，展示查询由 JobDisplaySnapshotStore.ts 负责回读与必要的写回。

## 哪条边负责广播，哪条边负责保存？

InfraModule 的 jobProcessEventRecorder 工厂传入广播回调。记录器消费开发者视图，再由实时服务把消息送往通知房间。回调在宿主内绑定，因此记录器无需导入页面组件。

JobDisplaySnapshotStore 根据事件构造展示文件。快照中的 producer.modules 仍有旧目录名，定位时用图中的完整路径。查不到事件时，分别检查内存保留范围和快照文件，别把两种缺失合并。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-08。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-694db873e92d"></a>I-694db873e92d | 静态 · ../observability/JobDisplaySnapshotStore.js | [lib/daemon/jobs/DaemonJobServices.ts L5](../../../lib/daemon/jobs/DaemonJobServices.ts#L5) | 未覆盖，仅验证导入语法 |
| <a id="I-5decce8762fb"></a>I-5decce8762fb | 静态 · ../observability/JobProcessEventRecorder.js | [lib/daemon/jobs/DaemonJobServices.ts L6](../../../lib/daemon/jobs/DaemonJobServices.ts#L6) | 未覆盖，仅验证导入语法 |
| <a id="I-d645124c1b0a"></a>I-d645124c1b0a | 类型 · ./JobProcessEventRecorder.js | [lib/daemon/observability/JobDisplaySnapshotStore.ts L21](../../../lib/daemon/observability/JobDisplaySnapshotStore.ts#L21) | 未覆盖，仅验证导入语法 |
| <a id="I-216e14e76ed1"></a>I-216e14e76ed1 | 静态 · ../infrastructure/realtime/RealtimeService.js | [lib/http/HttpServer.ts L15](../../../lib/http/HttpServer.ts#L15) | 未覆盖，仅验证导入语法 |
| <a id="I-011f6cc274bb"></a>I-011f6cc274bb | 静态 · ./routes/jobs.js | [lib/http/HttpServer.ts L34](../../../lib/http/HttpServer.ts#L34) | 未覆盖，仅验证导入语法 |
| <a id="I-3e78276fd96f"></a>I-3e78276fd96f | 混合 · ../../daemon/observability/JobDisplaySnapshotStore.js | [lib/http/routes/jobs.ts L31](../../../lib/http/routes/jobs.ts#L31) | 未覆盖，仅验证导入语法 |
| <a id="I-3f806709d5ad"></a>I-3f806709d5ad | 类型 · ../../daemon/observability/JobProcessEventRecorder.js | [lib/infrastructure/realtime/RealtimeService.ts L8](../../../lib/infrastructure/realtime/RealtimeService.ts#L8) | 未覆盖，仅验证导入语法 |
| <a id="I-454530fdeb48"></a>I-454530fdeb48 | 静态 · ../../daemon/observability/JobDisplaySnapshotStore.js | [lib/injection/modules/InfraModule.ts L23](../../../lib/injection/modules/InfraModule.ts#L23) | 未覆盖，仅验证导入语法 |
| <a id="I-12d2de973172"></a>I-12d2de973172 | 静态 · ../../daemon/observability/JobProcessEventRecorder.js | [lib/injection/modules/InfraModule.ts L24](../../../lib/injection/modules/InfraModule.ts#L24) | 未覆盖，仅验证导入语法 |
| <a id="I-07190db1ae93"></a>I-07190db1ae93 | 静态 · ../../infrastructure/realtime/RealtimeService.js | [lib/injection/modules/InfraModule.ts L28](../../../lib/injection/modules/InfraModule.ts#L28) | 未覆盖，仅验证导入语法 |

继续阅读　[实时通知与进度](../08/README.md)
