---
{
  "id": "06-files",
  "title": "后台服务与退出的文件依赖",
  "question": "后台服务与退出的文件依赖",
  "diagramId": "F-06",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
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
    "06"
  ]
}
---

# 后台服务与退出的文件依赖

**识别后台进程要跨两个入口。** 监督器负责启动和等待，daemon-server.ts 才是处理初始化、监听与退出的执行文件。两者都依赖项目路径解析。

假设终端认为服务没有就绪，而浏览器能打开一个地址。先核对哪份运行记录被读取，再检查健康响应的生产位置。

<!-- diagram -->

## 图中术语

实线表示运行时导入，只有类型的导入用虚线表示。图中的 daemon.ts 是健康等接口的路由模块，daemon-server.ts 是进程入口。

## 沿导入核对使用位置

先看后台主函数如何取到[运行目录解析器](#I-a5cbfe848135)和[遗留任务处理器](#I-45ff67a0e66f)。两条导入都由后台入口持有，前者提供位置，后者修改旧任务状态。

先从 `daemon-server.ts` 查 `initializeServerRuntime` 和 `markInterruptedDaemonJobs`。再切到全图，比较 `DaemonSupervisor.ts` 与后台入口对 `ProjectScopeRegistry.ts` 的引用。它们必须找到同一目标项目下的运行状态。

从 `HttpServer.ts` 追到 `daemon.ts`，核对健康数据取自哪个服务容器和工作空间。

## 监督器为什么没有导入后台主函数？

DaemonSupervisor 解析编译后的 daemon-server.js 路径并启动子进程。检查入口的使用行，会看到初始化、挂载与进程状态写入在子进程里。跨进程启动不产生 import。

状态文件中的项目与端口把双方连接起来。子进程调用服务健康端点，监督器再读该端点并比对身份。两次请求的消费位置可在[后台启动时序](../06/README.md)核对。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-06。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-64b25281b0d7"></a>I-64b25281b0d7 | 静态 · ../lib/Bootstrap.js | [bin/daemon-server.ts L21](../../../bin/daemon-server.ts#L21) | 未覆盖，仅验证导入语法 |
| <a id="I-45ff67a0e66f"></a>I-45ff67a0e66f | 静态 · ../lib/daemon/jobs/DaemonJobRunner.js | [bin/daemon-server.ts L22](../../../bin/daemon-server.ts#L22) | 未覆盖，仅验证导入语法 |
| <a id="I-8dbe02c89e76"></a>I-8dbe02c89e76 | 静态 · ../lib/daemon/runtime/ServerStartupBoundary.js | [bin/daemon-server.ts L24](../../../bin/daemon-server.ts#L24) | 未覆盖，仅验证导入语法 |
| <a id="I-d461d9224520"></a>I-d461d9224520 | 静态 · ../lib/http/HttpServer.js | [bin/daemon-server.ts L25](../../../bin/daemon-server.ts#L25) | 未覆盖，仅验证导入语法 |
| <a id="I-92aa5c7f756f"></a>I-92aa5c7f756f | 静态 · ../lib/http/routes/daemon.js | [bin/daemon-server.ts L26](../../../bin/daemon-server.ts#L26) | 未覆盖，仅验证导入语法 |
| <a id="I-02971235a246"></a>I-02971235a246 | 静态 · ../lib/injection/ServiceContainer.js | [bin/daemon-server.ts L28](../../../bin/daemon-server.ts#L28) | 未覆盖，仅验证导入语法 |
| <a id="I-a5cbfe848135"></a>I-a5cbfe848135 | 静态 · ../lib/project-scope/ProjectScopeRegistry.js | [bin/daemon-server.ts L29](../../../bin/daemon-server.ts#L29) | 未覆盖，仅验证导入语法 |
| <a id="I-fe648bc93148"></a>I-fe648bc93148 | 静态 · ./project-scope/ProjectScopeRegistry.js | [lib/Bootstrap.ts L12](../../../lib/Bootstrap.ts#L12) | 未覆盖，仅验证导入语法 |
| <a id="I-fbb076baad3b"></a>I-fbb076baad3b | 类型 · ../../injection/ServiceContainer.js | [lib/daemon/jobs/DaemonJobRunner.ts L5](../../../lib/daemon/jobs/DaemonJobRunner.ts#L5) | 未覆盖，仅验证导入语法 |
| <a id="I-5e459ede4439"></a>I-5e459ede4439 | 静态 · ../../project-scope/ProjectScopeRegistry.js | [lib/daemon/runtime/DaemonSupervisor.ts L22](../../../lib/daemon/runtime/DaemonSupervisor.ts#L22) | 未覆盖，仅验证导入语法 |
| <a id="I-2dac4c0ab2dc"></a>I-2dac4c0ab2dc | 类型 · ../../Bootstrap.js | [lib/daemon/runtime/ServerStartupBoundary.ts L1](../../../lib/daemon/runtime/ServerStartupBoundary.ts#L1) | 未覆盖，仅验证导入语法 |
| <a id="I-b6a083f7d289"></a>I-b6a083f7d289 | 静态 · ../injection/ServiceContainer.js | [lib/http/HttpServer.ts L16](../../../lib/http/HttpServer.ts#L16) | 未覆盖，仅验证导入语法 |
| <a id="I-b4739a77815f"></a>I-b4739a77815f | 静态 · ./routes/daemon.js | [lib/http/HttpServer.ts L26](../../../lib/http/HttpServer.ts#L26) | 未覆盖，仅验证导入语法 |
| <a id="I-e69b1a0363f2"></a>I-e69b1a0363f2 | 静态 · ../../injection/ServiceContainer.js | [lib/http/routes/daemon.ts L35](../../../lib/http/routes/daemon.ts#L35) | 未覆盖，仅验证导入语法 |
| <a id="I-451f43594b7b"></a>I-451f43594b7b | 静态 · ../../project-scope/ProjectScopeRegistry.js | [lib/http/routes/daemon.ts L36](../../../lib/http/routes/daemon.ts#L36) | 未覆盖，仅验证导入语法 |

继续阅读　[后台服务与退出](../06/README.md)
