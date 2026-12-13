---
{
  "id": "03-files",
  "title": "运行时启动与关闭的文件依赖",
  "question": "运行时启动与关闭的文件依赖",
  "diagramId": "F-03",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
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
    "03"
  ]
}
---

# 运行时启动与关闭的文件依赖

daemon-server.ts 持有 AppRuntime 实例，ServerStartupBoundary.ts 只关心启动结果。打开这两个文件指向 Bootstrap.ts 的边，比较类型引用与实际构造。

沿 Bootstrap.ts 的下游能分别找到范围解析、配置加载、数据库与网关。先查出错的启动阶段，再看它拿到哪个实例。

<!-- diagram -->

## 图中术语

箭头从导入方指向被引用文件。类型仅在编译期生效，动态导入记录可用的加载路径。同向合线可能包含多种引用，点选具体编号后可分别检查。

## 沿导入核对使用位置

两个启动器都直接调用服务启动检查，对照 [API 服务入口](#I-64621ca33659)和[后台入口](#I-8dbe02c89e76)。启动检查只从 Bootstrap [导入组件类型](#I-2dac4c0ab2dc)，具体运行对象由调用者提供。

## 为什么启动边界只引用 AppRuntime 的类型？

ServerStartupBoundary.ts 接受具备 initialize 方法的对象。AppRuntime 的具体构造分别在两个启动文件中。顺着箭头先看调用位置，再看返回类型 AppRuntimeComponents，就能找到哪一侧判断 startupDisposition。

Bootstrap.ts 引入 AppConfigLoader.ts，后者给 Core 的 ConfigLoader 指定包根。配置来源与服务器是否继续启动是两次判断。要核对重置流程的调用者，再展开 StrictExternalSetupRecovery.ts 的上游。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-03。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-d10fcb53fb06"></a>I-d10fcb53fb06 | 静态 · ../lib/Bootstrap.js | [bin/api-server.ts L13](../../../bin/api-server.ts#L13) | 未覆盖，仅验证导入语法 |
| <a id="I-64621ca33659"></a>I-64621ca33659 | 静态 · ../lib/daemon/runtime/ServerStartupBoundary.js | [bin/api-server.ts L14](../../../bin/api-server.ts#L14) | 未覆盖，仅验证导入语法 |
| <a id="I-64b25281b0d7"></a>I-64b25281b0d7 | 静态 · ../lib/Bootstrap.js | [bin/daemon-server.ts L21](../../../bin/daemon-server.ts#L21) | 未覆盖，仅验证导入语法 |
| <a id="I-8dbe02c89e76"></a>I-8dbe02c89e76 | 静态 · ../lib/daemon/runtime/ServerStartupBoundary.js | [bin/daemon-server.ts L24](../../../bin/daemon-server.ts#L24) | 未覆盖，仅验证导入语法 |
| <a id="I-a5cbfe848135"></a>I-a5cbfe848135 | 静态 · ../lib/project-scope/ProjectScopeRegistry.js | [bin/daemon-server.ts L29](../../../bin/daemon-server.ts#L29) | 未覆盖，仅验证导入语法 |
| <a id="I-ef6dbc832321"></a>I-ef6dbc832321 | 静态 · @alembic/core/database | [lib/Bootstrap.ts L2](../../../lib/Bootstrap.ts#L2) | 未覆盖，仅验证导入语法 |
| <a id="I-1355deb5387f"></a>I-1355deb5387f | 混合 · ./governance/gateway/Gateway.js | [lib/Bootstrap.ts L8](../../../lib/Bootstrap.ts#L8) | 未覆盖，仅验证导入语法 |
| <a id="I-db707e8dd687"></a>I-db707e8dd687 | 静态 · ./infrastructure/config/AppConfigLoader.js | [lib/Bootstrap.ts L11](../../../lib/Bootstrap.ts#L11) | 未覆盖，仅验证导入语法 |
| <a id="I-fe648bc93148"></a>I-fe648bc93148 | 静态 · ./project-scope/ProjectScopeRegistry.js | [lib/Bootstrap.ts L12](../../../lib/Bootstrap.ts#L12) | 未覆盖，仅验证导入语法 |
| <a id="I-fafd7bddbd23"></a>I-fafd7bddbd23 | 混合 · ./recipe-pipeline/generate/strict/StrictExternalSetupRecovery.js | [lib/Bootstrap.ts L13](../../../lib/Bootstrap.ts#L13) | 未覆盖，仅验证导入语法 |
| <a id="I-2dac4c0ab2dc"></a>I-2dac4c0ab2dc | 类型 · ../../Bootstrap.js | [lib/daemon/runtime/ServerStartupBoundary.ts L1](../../../lib/daemon/runtime/ServerStartupBoundary.ts#L1) | 未覆盖，仅验证导入语法 |
| <a id="I-ec023b613466"></a>I-ec023b613466 | 静态 · @alembic/core/config | [lib/infrastructure/config/AppConfigLoader.ts L1](../../../lib/infrastructure/config/AppConfigLoader.ts#L1) | 未覆盖，仅验证导入语法 |

继续阅读　[运行时启动与关闭](../03/README.md)
