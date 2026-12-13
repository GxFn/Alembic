---
{
  "id": "06",
  "title": "后台服务与退出",
  "question": "进程还在，为什么任务已经失败？",
  "diagramId": "G-06",
  "viewType": "运行时序",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/daemon/runtime/DaemonSupervisor.ts",
    "bin/daemon-server.ts",
    "lib/daemon/runtime/ServerStartupBoundary.ts",
    "lib/daemon/jobs/DaemonJobRunner.ts",
    "lib/http/routes/daemon.ts",
    "lib/Bootstrap.ts",
    "lib/injection/ServiceContainer.ts",
    "lib/http/HttpServer.ts",
    "lib/project-scope/ProjectScopeRegistry.ts"
  ],
  "schemaPaths": [
    "lib/daemon/runtime/DaemonSupervisor.ts"
  ],
  "testPaths": [
    "test/integration/ServiceContainer.test.ts",
    "test/unit/DaemonJobRunner.test.ts",
    "test/unit/DaemonHealthRoute.test.ts",
    "test/unit/DaemonSupervisor.test.ts",
    "test/integration/ShutdownCoordinator.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "运行时序所引路径或导入变化"
  ],
  "sourceFingerprint": "4190c6c256a81f073308734f9f2a713dc08e6fe62d7c28f81ecf1771fd7846f6",
  "related": [
    "03",
    "07",
    "08",
    "19"
  ]
}
---

# 进程还在，为什么任务已经失败？

**新进程可以已经就绪，旧任务仍然失败。** 新进程进入服务初始化后，先把上一实例遗留的活动任务标为中断。监督器随后才检查新进程是否能服务当前项目。

设想网络规范的提取中途遇到重启。网页已经能打开，原任务却显示 `DAEMON_RESTARTED`。用原任务编号查中断记录，再用当前项目的健康信息判断新实例。两次查询针对不同对象。

下图跟踪普通启动需要新建进程时的路径，以及后续的一次有序退出。若原实例已就绪且未要求重启，监督器可直接复用它。

<!-- diagram -->

## 图中术语

**监督器**负责启动、等待和识别进程。**后台进程**指实际提供网页与服务的 daemon。**运行状态**保存进程位置和身份。**任务存储**按工作编号保留分析结果。

## 正常路径与成功判据

**先由进程自检。** 后台进程配置项目路径，等待运行时和容器初始化，处理遗留任务，再监听 HTTP。文件变化收集与演化巡检可独立关闭。服务通过实际监听端口请求 `/api/v1/daemon/health`，等待上限一秒。此处要求 HTTP 响应成功并且正文的 `success` 为真。

**再由监督器[核对身份](#E-06-07)。** 状态文件写入后，监督器将健康响应与登记数据比对。只有项目根、数据根、项目标识、数据库路径、迁移版本、当前包版本和 daemon 模式符合预期，才报告 `ready`。网页静态资源缺失时仍可提供接口，状态中的网页入口会指向 `/api-spec`。

**任务结果另查。** 健康探测不读取某个任务的分析结论。若需要知道生成了几条候选，转到[任务终态](../19/README.md)，核对原任务、会话摘要与具体条目。

## 异常与恢复

如果进程仍在而状态是 `starting`，先看健康探测是否超时或无法解析。`stale` 还可能来自旧构建、已失效的进程号或返回了另一项目的身份。不要只凭一个存活进程号重发知识生产任务。

后台入口为[有序退出](#E-06-09)登记处理活动任务的 `DAEMON_SHUTDOWN` 钩子，并协调停止巡检、文件收集、定时器、HTTP 与数据库，最后清理运行状态。异常进程可能来不及走完这条路径，下一次启动才处理遗留任务。严格停机接受后若受监控的关闭步骤失败，清理钩子会保留运行状态供核对。

## 设计取舍与职责边界

运行状态和可执行入口注册表寿命不同。正常关闭删除运行记录和进程号，保留入口位置，方便下次找到启动程序。入口存在只能说明曾经登记过它。关闭步骤按注册顺序的逆序执行，这条次序由退出协调器独立测试约束。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-06。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-06-05"></a>E-06-05 | 监督器 → 后台进程 · 按项目启动 | [lib/daemon/runtime/DaemonSupervisor.ts L144](../../../lib/daemon/runtime/DaemonSupervisor.ts#L144) · [lib/daemon/runtime/DaemonSupervisor.ts L176](../../../lib/daemon/runtime/DaemonSupervisor.ts#L176) · [lib/daemon/runtime/DaemonSupervisor.ts L203](../../../lib/daemon/runtime/DaemonSupervisor.ts#L203) · [bin/daemon-server.ts L54](../../../bin/daemon-server.ts#L54) | 未覆盖  没有用严格启动的专门测试推断普通子进程启动已验证。 |
| <a id="E-06-01"></a>E-06-01 | 后台进程 → 启动边界 · 绑定项目 | [bin/daemon-server.ts L71](../../../bin/daemon-server.ts#L71) · [lib/daemon/runtime/ServerStartupBoundary.ts L12](../../../lib/daemon/runtime/ServerStartupBoundary.ts#L12) | 间接覆盖 [test/integration/ServiceContainer.test.ts L93](../../../test/integration/ServiceContainer.test.ts#L93) 断言容器可提供数据库，未覆盖服务端各启动状态。 |
| <a id="E-06-02"></a>E-06-02 | 后台进程 → 任务存储 · 处理遗留任务 | [bin/daemon-server.ts L94](../../../bin/daemon-server.ts#L94) · [lib/daemon/jobs/DaemonJobRunner.ts L572](../../../lib/daemon/jobs/DaemonJobRunner.ts#L572) | 直接覆盖 [test/unit/DaemonJobRunner.test.ts L145](../../../test/unit/DaemonJobRunner.test.ts#L145) 以重启原因为输入，断言存储记录的状态为 failed，错误码与说明一致。 |
| <a id="E-06-03"></a>E-06-03 | 后台进程 → 本地 HTTP · 自检健康响应 | [bin/daemon-server.ts L109](../../../bin/daemon-server.ts#L109) · [bin/daemon-server.ts L253](../../../bin/daemon-server.ts#L253) · [bin/daemon-server.ts L279](../../../bin/daemon-server.ts#L279) · [bin/daemon-server.ts L404](../../../bin/daemon-server.ts#L404) · [lib/http/routes/daemon.ts L167](../../../lib/http/routes/daemon.ts#L167) | 间接覆盖 [test/unit/DaemonHealthRoute.test.ts L119](../../../test/unit/DaemonHealthRoute.test.ts#L119) 路由用例检查响应状态 200，没有覆盖进程自检的超时与响应体判断。 |
| <a id="E-06-04"></a>E-06-04 | 后台进程 → 运行状态 · 公布就绪地址 | [bin/daemon-server.ts L201](../../../bin/daemon-server.ts#L201) · [bin/daemon-server.ts L320](../../../bin/daemon-server.ts#L320) · [bin/daemon-server.ts L380](../../../bin/daemon-server.ts#L380) | 间接覆盖 [test/unit/DaemonSupervisor.test.ts L177](../../../test/unit/DaemonSupervisor.test.ts#L177) 只验证 Ghost 模式下状态文件位置，未断言后台进程组装的全部字段。 |
| <a id="E-06-06"></a>E-06-06 | 监督器 → 运行状态 · 读取进程记录 | [lib/daemon/runtime/DaemonSupervisor.ts L70](../../../lib/daemon/runtime/DaemonSupervisor.ts#L70) | 直接覆盖 [test/unit/DaemonSupervisor.test.ts L516](../../../test/unit/DaemonSupervisor.test.ts#L516) 模拟旧构建的存活进程，检查被判为过期的具体原因。 |
| <a id="E-06-07"></a>E-06-07 | 监督器 → 本地 HTTP · 比对服务身份 | [lib/daemon/runtime/DaemonSupervisor.ts L112](../../../lib/daemon/runtime/DaemonSupervisor.ts#L112) · [lib/daemon/runtime/DaemonSupervisor.ts L578](../../../lib/daemon/runtime/DaemonSupervisor.ts#L578) · [lib/http/routes/daemon.ts L115](../../../lib/http/routes/daemon.ts#L115) | 直接覆盖 [test/unit/DaemonSupervisor.test.ts L437](../../../test/unit/DaemonSupervisor.test.ts#L437) 监督器对身份匹配的模拟健康响应给出 ready。 |
| <a id="E-06-08"></a>E-06-08 | 本地 HTTP → 监督器 · 区分探测结果 | [lib/daemon/runtime/DaemonSupervisor.ts L558](../../../lib/daemon/runtime/DaemonSupervisor.ts#L558) · [lib/daemon/runtime/DaemonSupervisor.ts L121](../../../lib/daemon/runtime/DaemonSupervisor.ts#L121) | 直接覆盖 [test/unit/DaemonSupervisor.test.ts L466](../../../test/unit/DaemonSupervisor.test.ts#L466) 模拟探测抛出超时，直接断言监督器报告 starting。身份失配是独立分支。 |
| <a id="E-06-09"></a>E-06-09 | 后台进程 → 运行状态 · 有序退出清理 | [bin/daemon-server.ts L170](../../../bin/daemon-server.ts#L170) · [bin/daemon-server.ts L341](../../../bin/daemon-server.ts#L341) | 间接覆盖 [test/integration/ShutdownCoordinator.test.ts L116](../../../test/integration/ShutdownCoordinator.test.ts#L116) 独立测试核实协调器后注册先执行，未实际启动并关闭 daemon。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 刚重启 · 旧工作在上次退出时仍被登记为活动 | [E-06-05](#E-06-05) → [E-06-01](#E-06-01) → [E-06-02](#E-06-02) | 直接覆盖 · [test/unit/DaemonJobRunner.test.ts L145](../../../test/unit/DaemonJobRunner.test.ts#L145)。以重启原因为输入，断言存储记录的状态为 failed，错误码与说明一致。 |
| 探活成功 · 本进程自检返回成功 | [E-06-05](#E-06-05) → [E-06-01](#E-06-01) → [E-06-03](#E-06-03) | 间接覆盖 · [test/unit/DaemonHealthRoute.test.ts L119](../../../test/unit/DaemonHealthRoute.test.ts#L119)。路由用例检查响应状态 200，没有覆盖进程自检的超时与响应体判断。 |
| 只有进程号 · 没有有效运行记录和匹配的健康信息 | [E-06-06](#E-06-06) | 仅源码 · 未找到该条件的专门断言。只有进程号的情况按状态读取实现判读。旧版本进程的 stale 用例不覆盖当前缺记录分支。 |
| 探测超时 · 进程存活，构建未过期，健康结果为空 | [E-06-06](#E-06-06) → [E-06-07](#E-06-07) → [E-06-08](#E-06-08) | 直接覆盖 · [test/unit/DaemonSupervisor.test.ts L466](../../../test/unit/DaemonSupervisor.test.ts#L466)。模拟探测抛出超时，直接断言监督器报告 starting。身份失配是独立分支。 |
| 身份不合 · 健康端点有响应，迁移版本与登记值不一致 | [E-06-06](#E-06-06) → [E-06-07](#E-06-07) | 直接覆盖 · [test/unit/DaemonSupervisor.test.ts L450](../../../test/unit/DaemonSupervisor.test.ts#L450)。健康检查有响应但迁移版本不符。监督器报告进程存在且身份不匹配。 |

继续阅读　[后台服务与退出的文件依赖](../06/file-dependencies.md) · [运行时启动与关闭](../03/README.md) · [HTTP 与网页托管](../07/README.md) · [实时通知与进度](../08/README.md) · [取消、中断与恢复](../19/README.md)
