---
{
  "id": "07",
  "title": "HTTP 与网页托管",
  "question": "点击一次扫描，HTTP 202 到底确认了什么？",
  "diagramId": "G-07",
  "viewType": "运行时序",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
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
    "06",
    "08",
    "10",
    "j4"
  ]
}
---

# 点击一次扫描，HTTP 202 到底确认了什么？

**收到 HTTP 202，先保存 jobId。** 路由已经创建任务记录并安排后台执行。此时还不知道提取会生成几条候选，也不知道最后会不会成功。

审核者提交一次首扫后关闭了页面。后来同事在网页上看到失败，两次结果都可能属实。用原编号查询这次任务，比再次提交更容易解释发生过什么。

图中区分的是服务端发送响应和调度执行的顺序。数据在网络上传输时，后台工作可能已经开始。

<!-- diagram -->

## 图中术语

**请求体合同**规定字段、默认值和有效范围。**队列**在这里由任务记录与进程内的微任务调度组成。**202** 是受理状态码。

## 正常路径与成功判据

先看[首扫声明与处理器](#A-b14c904f2941)，再对比[同一个文件中的重扫声明](#A-a882c38180c8)。在终端直接启动时没有这次 202 交接，见[两个入口对读](../02/README.md)。

服务端将任务路由挂在 `/api/v1/jobs`。首扫的局部路径是 `/bootstrap`，重扫是 `/rescan`。两者先经过各自的请求体校验和入口检查。即使 HTTP 服务已注入网关工具，这两个处理器仍直接调用 [enqueueDaemonJob](#E-07-03)。

任务编号由存储层创建，随后记录入队事件并安排异步执行。服务端把 `jobId`、`statusUrl`、`eventsUrl` 和 `displaySnapshotUrl` 放进 [202 响应](#E-07-05)的 data 字段。每个地址都使用同一个编号。可以先读状态，进度不足时再读事件或展示快照。

重扫的参数合同独立定义。例如重扫可接收可转成整数的文件数，还会比较阶段和挖掘方式是否相容。不能把首扫的上限直接套在重扫上。

## 异常与恢复

- **400**　首扫的 maxFiles 为 0 时，校验器在入队前返回。检查字段名、数值范围和 JSON 类型。
- **401**　任务处理器拒绝无效的随请求提供的令牌。此时还没进入队列。具体条件见[入口检查](#E-07-06)。
- **202 后失败**　检查原任务的错误和阶段。若响应丢失，先用项目和现有任务列表确认是否已经创建记录，尤其不能把重复首扫当成查询操作。
- **查询为 404**　该服务的存储未找到这个编号。先核对当前项目及返回地址。

**网页托管另有分支。** 静态资源可用时，普通前端路径可以回退到 index.html。以 /api 或 /socket.io 开头的请求会继续经服务器处理。网页能打开，无法证明某个后台接口已成功执行。

## 设计取舍与职责边界

HTTP 请求处理器负责受理，后台执行器负责推进和记录结果。页面关闭本身没有发出取消请求。查看接收回执后的完整追踪路径，可继续读[网页请求旅程](../j4/README.md)。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-07。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-07-01"></a>E-07-01 | HTTP 服务 → 任务路由 · 匹配首扫 | [lib/http/HttpServer.ts L91](../../../lib/http/HttpServer.ts#L91) · [lib/http/HttpServer.ts L243](../../../lib/http/HttpServer.ts#L243) · [lib/http/routes/jobs.ts L289](../../../lib/http/routes/jobs.ts#L289) · [lib/http/HttpServer.ts L614](../../../lib/http/HttpServer.ts#L614) | 未覆盖  未在临时服务器上完成首扫请求的路由匹配断言，按注册点与处理器核对。 |
| <a id="E-07-02"></a>E-07-02 | 任务路由 → 参数校验 · 解析请求体 | [lib/http/routes/jobs.ts L43](../../../lib/http/routes/jobs.ts#L43) · [lib/http/middleware/validate.ts L28](../../../lib/http/middleware/validate.ts#L28) · [lib/http/routes/jobs.ts L80](../../../lib/http/routes/jobs.ts#L80) · [lib/http/routes/jobs.ts L110](../../../lib/http/routes/jobs.ts#L110) | 间接覆盖 [test/integration/ValidateMiddleware.test.ts L90](../../../test/integration/ValidateMiddleware.test.ts#L90) 通用中间件测试用的是示例字段，直接断言 400。首扫上限和默认值来自生产合同。 |
| <a id="E-07-06"></a>E-07-06 | 参数校验 → 任务路由 · 交回有效参数 | [lib/http/middleware/validate.ts L42](../../../lib/http/middleware/validate.ts#L42) · [lib/http/routes/jobs.ts L289](../../../lib/http/routes/jobs.ts#L289) · [lib/http/routes/jobs.ts L1049](../../../lib/http/routes/jobs.ts#L1049) | 间接覆盖 [test/integration/ValidateMiddleware.test.ts L62](../../../test/integration/ValidateMiddleware.test.ts#L62) 测试确认校验器把默认值写回请求体，未验证首扫处理器的令牌检查。 |
| <a id="E-07-03"></a>E-07-03 | 任务路由 → 任务队列 · 创建任务 | [lib/http/routes/jobs.ts L293](../../../lib/http/routes/jobs.ts#L293) · [lib/daemon/jobs/DaemonJobRunner.ts L62](../../../lib/daemon/jobs/DaemonJobRunner.ts#L62) · [lib/daemon/jobs/DaemonJobRunner.ts L87](../../../lib/daemon/jobs/DaemonJobRunner.ts#L87) · [lib/injection/modules/InfraModule.ts L86](../../../lib/injection/modules/InfraModule.ts#L86) | 间接覆盖 [test/unit/DaemonJobRunner.test.ts L115](../../../test/unit/DaemonJobRunner.test.ts#L115) 用例断言已入队记录发生异步错误后为 failed，未验证 HTTP 创建记录的每一步。 |
| <a id="E-07-04"></a>E-07-04 | 任务队列 → 任务路由 · 返回任务记录 | [lib/daemon/jobs/DaemonJobRunner.ts L110](../../../lib/daemon/jobs/DaemonJobRunner.ts#L110) · [lib/http/routes/jobs.ts L294](../../../lib/http/routes/jobs.ts#L294) | 未覆盖  源码可见微任务与同步返回顺序，未找到独立断言同时验证二者的相对时点。 |
| <a id="E-07-05"></a>E-07-05 | 任务路由 → HTTP 服务 · 发出受理响应 | [lib/http/routes/jobs.ts L301](../../../lib/http/routes/jobs.ts#L301) · [lib/http/routes/jobs.ts L339](../../../lib/http/routes/jobs.ts#L339) | 间接覆盖 [test/unit/JobsRoute.test.ts L29](../../../test/unit/JobsRoute.test.ts#L29) 精确断言事件地址的构造结果，没有断言整个首扫 POST 的受理码。 |
| <a id="E-07-07"></a>E-07-07 | 任务队列 → 执行器 · 推进后台工作 | [lib/daemon/jobs/DaemonJobRunner.ts L110](../../../lib/daemon/jobs/DaemonJobRunner.ts#L110) · [lib/daemon/jobs/DaemonJobRunner.ts L124](../../../lib/daemon/jobs/DaemonJobRunner.ts#L124) · [lib/daemon/jobs/DaemonJobRunner.ts L167](../../../lib/daemon/jobs/DaemonJobRunner.ts#L167) · [lib/daemon/jobs/DaemonJobRunner.ts L250](../../../lib/daemon/jobs/DaemonJobRunner.ts#L250) | 间接覆盖 [test/unit/DaemonJobRunnerPlanGate.test.ts L454](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L454) 模拟规划失败后断言存储中的任务失败，未要求客户端先收到 202。 |

### 声明与处理函数

| 入口编号 | 命令或路由 | 声明 | 处理函数 |
|---|---|---|---|
| <a id="A-b14c904f2941"></a>A-b14c904f2941 | POST · /api/v1/jobs/bootstrap | [lib/http/routes/jobs.ts L289](../../../lib/http/routes/jobs.ts#L289) | [lib/http/routes/jobs.ts L289](../../../lib/http/routes/jobs.ts#L289) |
| <a id="A-a882c38180c8"></a>A-a882c38180c8 | POST · /api/v1/jobs/rescan | [lib/http/routes/jobs.ts L314](../../../lib/http/routes/jobs.ts#L314) | [lib/http/routes/jobs.ts L314](../../../lib/http/routes/jobs.ts#L314) |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 参数无效 · 首扫请求中 maxFiles 为 0 | [E-07-01](#E-07-01) → [E-07-02](#E-07-02) | 间接覆盖 · [test/integration/ValidateMiddleware.test.ts L90](../../../test/integration/ValidateMiddleware.test.ts#L90)。通用中间件测试用的是示例字段，直接断言 400。首扫上限和默认值来自生产合同。 |
| 收到 202 · 响应中已有 jobId | [E-07-01](#E-07-01) → [E-07-02](#E-07-02) → [E-07-06](#E-07-06) → [E-07-03](#E-07-03) → [E-07-04](#E-07-04) → [E-07-05](#E-07-05) | 间接覆盖 · [test/unit/JobsRoute.test.ts L29](../../../test/unit/JobsRoute.test.ts#L29)。精确断言事件地址的构造结果，没有断言整个首扫 POST 的受理码。 |
| 执行失败 · 同一编号后来返回 failed | [E-07-01](#E-07-01) → [E-07-02](#E-07-02) → [E-07-06](#E-07-06) → [E-07-03](#E-07-03) → [E-07-07](#E-07-07) | 间接覆盖 · [test/unit/DaemonJobRunnerPlanGate.test.ts L454](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L454)。模拟规划失败后断言存储中的任务失败，未要求客户端先收到 202。 |

继续阅读　[HTTP 与网页托管的文件依赖](../07/file-dependencies.md) · [后台服务与退出](../06/README.md) · [实时通知与进度](../08/README.md) · [知识生产调度](../10/README.md) · [网页请求如何抵达服务](../j4/README.md)
