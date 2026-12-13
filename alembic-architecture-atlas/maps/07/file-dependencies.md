---
{
  "id": "07-files",
  "title": "HTTP 与网页托管的文件依赖",
  "question": "HTTP 与网页托管的文件依赖",
  "diagramId": "F-07",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/http/HttpServer.ts",
    "lib/http/routes/jobs.ts",
    "lib/http/middleware/validate.ts",
    "lib/daemon/jobs/DaemonJobRunner.ts",
    "lib/injection/modules/InfraModule.ts",
    "lib/daemon/jobs/DaemonJobServices.ts",
    "lib/daemon/observability/JobDisplaySnapshotStore.ts",
    "lib/injection/ServiceContainer.ts"
  ],
  "schemaPaths": [
    "lib/http/routes/jobs.ts",
    "lib/http/middleware/validate.ts"
  ],
  "testPaths": [
    "test/integration/ValidateMiddleware.test.ts",
    "test/unit/DaemonJobRunner.test.ts",
    "test/unit/JobsRoute.test.ts",
    "test/unit/DaemonJobRunnerPlanGate.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "运行时序所引路径或导入变化"
  ],
  "sourceFingerprint": "0ab96f3a58006c19bf86fce265820c8383a85ed5c35100b1c0b129bb8b183de2",
  "related": [
    "07"
  ]
}
---

# HTTP 与网页托管的文件依赖

**首扫从 HttpServer.ts 挂到 jobs.ts，再直接进入 DaemonJobRunner.ts。** 沿这三处可以分清「请求到达」「已经受理」和「执行失败」。

若 HTTP 返回参数错误，先找校验器。若已经收到编号后才失败，就从任务队列的执行入口继续查。

<!-- diagram -->

## 图中术语

**路由模块**声明局部路径，**挂载点**决定最终前缀。混合导入中类型成员不会在运行时创建实例。部分服务通过容器名称取得，不能直接从文件连线判断它们是否可用。

## 沿导入核对使用位置

沿 [HTTP 挂载](#I-011f6cc274bb)找到任务路由，再打开[任务队列的引用](#I-076329cbf72d)，对照首扫、重扫和取消三个处理器分别使用了哪个成员。

从 `HttpServer.ts` 的 jobsRouter 看挂载点，接着点 `jobs.ts` 指向 `validate.ts` 的边。参数规则写在路由文件里，校验器负责把有效体交给后续处理器。

在 `jobs.ts` 搜索 `enqueueDaemonJob`。同一个函数被首扫和重扫共用。点选具体引用可查看各自的使用位置。

## 作业状态到底从哪里读？

jobs.ts 取入队与取消函数。执行器对 DaemonJobServices.ts 的成员同时有导入和再导出。再导出只转交名字；查看 getJobStore 的使用行，才能确定谁取出存储。

getJobStore 优先向容器请求 jobStore，取用失败才按解析后的数据根建立存储实例。展示快照另有存储对象。不能从两处引用推断相同记录写了两次。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-07。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-fbb076baad3b"></a>I-fbb076baad3b | 类型 · ../../injection/ServiceContainer.js | [lib/daemon/jobs/DaemonJobRunner.ts L5](../../../lib/daemon/jobs/DaemonJobRunner.ts#L5) | 未覆盖，仅验证导入语法 |
| <a id="I-fdd990ee0701"></a>I-fdd990ee0701 | 静态 · ./DaemonJobServices.js | [lib/daemon/jobs/DaemonJobRunner.ts L17](../../../lib/daemon/jobs/DaemonJobRunner.ts#L17) | 未覆盖，仅验证导入语法 |
| <a id="I-1f739aaa1867"></a>I-1f739aaa1867 | 再导出 · ./DaemonJobServices.js | [lib/daemon/jobs/DaemonJobRunner.ts L38](../../../lib/daemon/jobs/DaemonJobRunner.ts#L38) | 未覆盖，仅验证导入语法 |
| <a id="I-8cb69969add5"></a>I-8cb69969add5 | 类型 · ../../injection/ServiceContainer.js | [lib/daemon/jobs/DaemonJobServices.ts L3](../../../lib/daemon/jobs/DaemonJobServices.ts#L3) | 未覆盖，仅验证导入语法 |
| <a id="I-694db873e92d"></a>I-694db873e92d | 静态 · ../observability/JobDisplaySnapshotStore.js | [lib/daemon/jobs/DaemonJobServices.ts L5](../../../lib/daemon/jobs/DaemonJobServices.ts#L5) | 未覆盖，仅验证导入语法 |
| <a id="I-b6a083f7d289"></a>I-b6a083f7d289 | 静态 · ../injection/ServiceContainer.js | [lib/http/HttpServer.ts L16](../../../lib/http/HttpServer.ts#L16) | 未覆盖，仅验证导入语法 |
| <a id="I-011f6cc274bb"></a>I-011f6cc274bb | 静态 · ./routes/jobs.js | [lib/http/HttpServer.ts L34](../../../lib/http/HttpServer.ts#L34) | 未覆盖，仅验证导入语法 |
| <a id="I-076329cbf72d"></a>I-076329cbf72d | 静态 · ../../daemon/jobs/DaemonJobRunner.js | [lib/http/routes/jobs.ts L24](../../../lib/http/routes/jobs.ts#L24) | 未覆盖，仅验证导入语法 |
| <a id="I-3e78276fd96f"></a>I-3e78276fd96f | 混合 · ../../daemon/observability/JobDisplaySnapshotStore.js | [lib/http/routes/jobs.ts L31](../../../lib/http/routes/jobs.ts#L31) | 未覆盖，仅验证导入语法 |
| <a id="I-7a6f27b56ccf"></a>I-7a6f27b56ccf | 静态 · ../../injection/ServiceContainer.js | [lib/http/routes/jobs.ts L37](../../../lib/http/routes/jobs.ts#L37) | 未覆盖，仅验证导入语法 |
| <a id="I-d19a45185ae6"></a>I-d19a45185ae6 | 静态 · ../middleware/validate.js | [lib/http/routes/jobs.ts L38](../../../lib/http/routes/jobs.ts#L38) | 未覆盖，仅验证导入语法 |

继续阅读　[HTTP 与网页托管](../07/README.md)
