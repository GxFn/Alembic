---
{
  "id": "03",
  "title": "运行时启动与关闭",
  "question": "启动函数正常返回，为什么没有 HTTP 服务？",
  "diagramId": "G-03",
  "viewType": "函数调用",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "bin/daemon-server.ts",
    "bin/api-server.ts",
    "lib/daemon/runtime/ServerStartupBoundary.ts",
    "lib/Bootstrap.ts",
    "lib/infrastructure/config/AppConfigLoader.ts",
    "lib/project-scope/ProjectScopeRegistry.ts",
    "lib/governance/gateway/Gateway.ts",
    "lib/recipe-pipeline/generate/strict/StrictExternalSetupRecovery.ts"
  ],
  "schemaPaths": [
    "lib/Bootstrap.ts",
    "lib/daemon/runtime/ServerStartupBoundary.ts"
  ],
  "testPaths": [
    "test/unit/StrictProductionBoundaryStatic.test.ts",
    "test/unit/StrictExternalSetupRecovery.test.ts",
    "test/unit/BootstrapRuntimeSettings.test.ts",
    "test/integration/GenerateLifecycle.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "函数调用所引路径或导入变化"
  ],
  "sourceFingerprint": "c7042abecdbb6b2bf818cf784d4fa8870d15a300a022f66bd21a41490655c3ce",
  "related": [
    "02",
    "04",
    "05",
    "22"
  ]
}
---

# 启动函数正常返回，为什么没有 HTTP 服务？

**先读启动结果里的 `startupDisposition`。** 正常返回可能只表示恢复或收尾动作执行完了。只有值为 `runtime-ready`，服务入口才会继续把基础组件交给容器。

假设日志里看不到端口。先分辨进程是按约定结束、在初始化中失败，还是已经越过启动检查但监听未就绪。三种情况的下一步不同。

<!-- diagram -->

## 图中术语

AppRuntime 是持有连接和基础设施的启动对象。Bootstrap 是它保留的导出名。启动边界是两个服务器入口共同使用的结果检查函数。

## 从配置到可用连接

1. [装入工作区设置](#E-03-05)。显式环境变量优先。未预先配置路径守卫时，普通进程可以用当前目录，MCP 模式缺少项目目录则直接报错。
2. 解析工作空间，在创建常规日志与数据库前处理[严格准备动作](#E-03-06)。这是停止启动的第一个正常出口。
3. 普通路径加载配置、打开数据库并执行迁移，接着初始化审计、技能钩子和网关。直到此时才把结果设为 ready。

## 异常与恢复

| 已知状态 | 可确认的结论 | 去哪里核对 |
|---|---|---|
| startup-action-completed | 只完成了启动动作 | 外部准备动作与回执 |
| initializing | 服务入口会拒绝它 | [检查函数的反例](#E-03-02) |
| runtime-ready | 基础资源可交给后续服务 | [后台探活与地址](../06/README.md) |

初始化本身抛错时，只有保留的外部 execute 会话才走[特定恢复流程](#E-03-07)。若恢复再失败，AggregateError 会保留两份错误。普通初始化失败不能据此推断数据库已回滚。

## 为什么区分调用者

`bin/api-server.ts` 和 `bin/daemon-server.ts` 都检查启动结果。CLI 的 `initBootstrap` 则直接等待初始化再返回实例。定位启动故障时要先确认走了哪条入口。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-03。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-03-01"></a>E-03-01 | 服务入口 → 启动边界 · 等待初始化 | [bin/daemon-server.ts L75](../../../bin/daemon-server.ts#L75) · [bin/api-server.ts L58](../../../bin/api-server.ts#L58) · [lib/daemon/runtime/ServerStartupBoundary.ts L12](../../../lib/daemon/runtime/ServerStartupBoundary.ts#L12) | 间接覆盖 [test/unit/StrictProductionBoundaryStatic.test.ts L15](../../../test/unit/StrictProductionBoundaryStatic.test.ts#L15) 静态测试确认 API 使用共同入口，不代表已经验证两种进程的启动结果。 |
| <a id="E-03-02"></a>E-03-02 | 启动边界 → 初始化 · 调用 initialize | [lib/daemon/runtime/ServerStartupBoundary.ts L12](../../../lib/daemon/runtime/ServerStartupBoundary.ts#L12) · [lib/Bootstrap.ts L94](../../../lib/Bootstrap.ts#L94) · [lib/Bootstrap.ts L144](../../../lib/Bootstrap.ts#L144) | 直接覆盖 [test/unit/StrictExternalSetupRecovery.test.ts L126](../../../test/unit/StrictExternalSetupRecovery.test.ts#L126) 用替身返回 initializing 时，断言启动边界明确拒绝。上一行另对 runtime-ready 返回原对象作断言。 |
| <a id="E-03-05"></a>E-03-05 | 初始化 → 配置选择 · 读取工作区设置 | [lib/Bootstrap.ts L98](../../../lib/Bootstrap.ts#L98) · [lib/Bootstrap.ts L162](../../../lib/Bootstrap.ts#L162) · [lib/Bootstrap.ts L398](../../../lib/Bootstrap.ts#L398) · [lib/infrastructure/config/AppConfigLoader.ts L1](../../../lib/infrastructure/config/AppConfigLoader.ts#L1) | 直接覆盖 [test/unit/BootstrapRuntimeSettings.test.ts L124](../../../test/unit/BootstrapRuntimeSettings.test.ts#L124) 显式指定向量提供方和模型后，本地端点没有混入进程配置。 |
| <a id="E-03-06"></a>E-03-06 | 初始化 → 外部准备 · 判断是否继续 | [lib/Bootstrap.ts L115](../../../lib/Bootstrap.ts#L115) · [lib/Bootstrap.ts L279](../../../lib/Bootstrap.ts#L279) | 间接覆盖 [test/unit/StrictProductionBoundaryStatic.test.ts L52](../../../test/unit/StrictProductionBoundaryStatic.test.ts#L52) 静态断言验证提前返回在加载配置之前，未运行真实外部准备。 |
| <a id="E-03-03"></a>E-03-03 | 初始化 → 数据库 · 连接与迁移 | [lib/Bootstrap.ts L123](../../../lib/Bootstrap.ts#L123) · [lib/Bootstrap.ts L203](../../../lib/Bootstrap.ts#L203) | 间接覆盖 [test/unit/StrictProductionBoundaryStatic.test.ts L58](../../../test/unit/StrictProductionBoundaryStatic.test.ts#L58) 测试比较源码文本顺序，要求外部重置发生在迁移前，不证明本次数据库迁移成功。 |
| <a id="E-03-04"></a>E-03-04 | 初始化 → 网关 · 创建请求入口 | [lib/Bootstrap.ts L135](../../../lib/Bootstrap.ts#L135) · [lib/Bootstrap.ts L245](../../../lib/Bootstrap.ts#L245) | 间接覆盖 [test/integration/GenerateLifecycle.test.ts L33](../../../test/integration/GenerateLifecycle.test.ts#L33) 断言初始化后存在网关，调用先后以源码为准。 |
| <a id="E-03-07"></a>E-03-07 | 初始化 → 失败恢复 · 检查执行会话 | [lib/Bootstrap.ts L149](../../../lib/Bootstrap.ts#L149) · [lib/Bootstrap.ts L305](../../../lib/Bootstrap.ts#L305) | 未覆盖  未找到同一用例对原初始化错误及恢复错误同时存在的验证。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 运行时就绪 · startupDisposition 为 runtime-ready | [E-03-01](#E-03-01) → [E-03-02](#E-03-02) | 直接覆盖 · [test/unit/StrictExternalSetupRecovery.test.ts L125](../../../test/unit/StrictExternalSetupRecovery.test.ts#L125)。检查服务启动边界将 ready 对象原样返回。 |
| 准备动作已完成 · 返回 startup-action-completed | [E-03-01](#E-03-01) → [E-03-02](#E-03-02) → [E-03-06](#E-03-06) | 间接覆盖 · [test/unit/StrictProductionBoundaryStatic.test.ts L52](../../../test/unit/StrictProductionBoundaryStatic.test.ts#L52)。静态断言验证提前返回在加载配置之前，未运行真实外部准备。 |
| 初始化中 · 仅拿到 initializing | [E-03-01](#E-03-01) → [E-03-02](#E-03-02) · 尚未就绪 | 直接覆盖 · [test/unit/StrictExternalSetupRecovery.test.ts L126](../../../test/unit/StrictExternalSetupRecovery.test.ts#L126)。用替身返回 initializing 时，断言启动边界明确拒绝。上一行另对 runtime-ready 返回原对象作断言。 |

继续阅读　[运行时启动与关闭的文件依赖](../03/file-dependencies.md) · [CLI 与知识生产](../02/README.md) · [容器与服务生命周期](../04/README.md) · [工作空间与 Ghost](../05/README.md) · [严格生产与公开切换](../22/README.md)
