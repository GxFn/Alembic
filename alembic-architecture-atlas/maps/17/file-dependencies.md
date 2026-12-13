---
{
  "id": "17-files",
  "title": "Guard 与规则反馈的文件依赖",
  "question": "为什么创建、启停和检查要分别追踪？",
  "diagramId": "F-17",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/shared/schemas/http-requests.ts",
    "lib/http/routes/guardRules.ts",
    "lib/http/middleware/gatewayMiddleware.ts",
    "lib/http/HttpServer.ts",
    "lib/governance/gateway/GatewayActionRegistry.ts",
    "lib/injection/modules/GuardModule.ts",
    "lib/governance/gateway/Gateway.ts",
    "lib/http/routes/guard.ts",
    "lib/injection/ServiceContainer.ts"
  ],
  "schemaPaths": [
    "lib/shared/schemas/http-requests.ts",
    "lib/injection/modules/GuardModule.ts"
  ],
  "testPaths": [
    "test/integration/ZodSchemas.test.ts",
    "test/unit/GuardModuleFileFirst.test.ts",
    "test/integration/TaskGuardApi.test.ts",
    "test/integration/GuardServiceFlow.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "函数调用所引路径或导入变化"
  ],
  "sourceFingerprint": "349b47ca6cc5058f48007480601612a4ca5e1f444770ee9fb8ac4a198b595ee7",
  "related": [
    "17"
  ]
}
---

# 为什么创建、启停和检查要分别追踪？

从 `HttpServer.ts` 查看 `guard.ts` 与 `guardRules.ts`。它们分别挂载在 `/api/v1/guard` 和 `/api/v1/rules`。同一个检查引擎能被多个入口使用，但接收的字段不同。

<!-- diagram -->

## 图中术语

**网关动作**是按名称登记的请求处理函数。**规则服务**处理规则管理与代码检查。**检查引擎**返回具体违规。画布只呈现模块间的导入证据。

## 沿导入核对使用位置

1. 打开 `HttpServer.ts` 到 [`gatewayMiddleware.ts`](#I-6ee4d6b1b1db) 的边，定位 Express 请求的 `req.gw` 是在哪里安装的。再查 [`GatewayActionRegistry.ts`](#I-6835c596fcb6) 注册的 `guard_rule:create`。注册与实际发请求是两件事。
2. 在 `guardRules.ts` 查 `create`、`enableRule`、`disableRule` 与 `checkCode`。后面三个请求由路由直接取得服务，不能把同名网关处理器自动画成它们的必经节点。
3. 查看 `guard.ts` 对 Core 的动态导入，对照 [`GuardModule.ts`](#I-60172279060b) 注册的默认引擎。路由允许在取不到服务时另行构造引擎。打开[单文件调用图](../17/README.md)核对发生条件。

## 同一规则为什么有两条执行入口？

guardRules.ts 把片段交给规则服务。guard.ts 为单文件请求取得检查引擎，使用内容或路径。两个文件都会取容器对象，实际调用的方法和参数并不相同。

追踪创建请求时从 req.gw 进入网关动作注册表，再回到 GuardModule 提供的服务。按名取用与动作分派都不会生成一条到具体工厂的静态导入边。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-17。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-6835c596fcb6"></a>I-6835c596fcb6 | 静态 · ../governance/gateway/GatewayActionRegistry.js | [lib/http/HttpServer.ts L14](../../../lib/http/HttpServer.ts#L14) | 未覆盖，仅验证导入语法 |
| <a id="I-b6a083f7d289"></a>I-b6a083f7d289 | 静态 · ../injection/ServiceContainer.js | [lib/http/HttpServer.ts L16](../../../lib/http/HttpServer.ts#L16) | 未覆盖，仅验证导入语法 |
| <a id="I-6ee4d6b1b1db"></a>I-6ee4d6b1b1db | 静态 · ./middleware/gatewayMiddleware.js | [lib/http/HttpServer.ts L19](../../../lib/http/HttpServer.ts#L19) | 未覆盖，仅验证导入语法 |
| <a id="I-d8158979aff9"></a>I-d8158979aff9 | 静态 · ./routes/guard.js | [lib/http/HttpServer.ts L31](../../../lib/http/HttpServer.ts#L31) | 未覆盖，仅验证导入语法 |
| <a id="I-baf10b30d4b3"></a>I-baf10b30d4b3 | 静态 · ./routes/guardRules.js | [lib/http/HttpServer.ts L32](../../../lib/http/HttpServer.ts#L32) | 未覆盖，仅验证导入语法 |
| <a id="I-4685282c235e"></a>I-4685282c235e | 静态 · ../../injection/ServiceContainer.js | [lib/http/middleware/gatewayMiddleware.ts L10](../../../lib/http/middleware/gatewayMiddleware.ts#L10) | 未覆盖，仅验证导入语法 |
| <a id="I-b14902d4e87e"></a>I-b14902d4e87e | 静态 · ../../injection/ServiceContainer.js | [lib/http/routes/guard.ts L15](../../../lib/http/routes/guard.ts#L15) | 未覆盖，仅验证导入语法 |
| <a id="I-520f33ae9458"></a>I-520f33ae9458 | 动态 · @alembic/core/guard · router.post /file | [lib/http/routes/guard.ts L59](../../../lib/http/routes/guard.ts#L59) | 未覆盖，仅验证导入语法 |
| <a id="I-668d2c94b978"></a>I-668d2c94b978 | 动态 · @alembic/core/guard · router.post /batch | [lib/http/routes/guard.ts L133](../../../lib/http/routes/guard.ts#L133) | 未覆盖，仅验证导入语法 |
| <a id="I-bb5838622053"></a>I-bb5838622053 | 类型查询 · @alembic/core/guard · _getEngine | [lib/http/routes/guard.ts L212](../../../lib/http/routes/guard.ts#L212) | 未覆盖，仅验证导入语法 |
| <a id="I-eef13766a7de"></a>I-eef13766a7de | 类型查询 · @alembic/core/guard · _getEngine | [lib/http/routes/guard.ts L213](../../../lib/http/routes/guard.ts#L213) | 未覆盖，仅验证导入语法 |
| <a id="I-09e02af25947"></a>I-09e02af25947 | 类型查询 · @alembic/core/guard · _getEngine | [lib/http/routes/guard.ts L215](../../../lib/http/routes/guard.ts#L215) | 未覆盖，仅验证导入语法 |
| <a id="I-fda19af41751"></a>I-fda19af41751 | 类型查询 · @alembic/core/guard · _getEngine | [lib/http/routes/guard.ts L222](../../../lib/http/routes/guard.ts#L222) | 未覆盖，仅验证导入语法 |
| <a id="I-77433a816466"></a>I-77433a816466 | 动态 · @alembic/core/guard · _getEngine | [lib/http/routes/guard.ts L234](../../../lib/http/routes/guard.ts#L234) | 未覆盖，仅验证导入语法 |
| <a id="I-d24f40b52415"></a>I-d24f40b52415 | 静态 · ../../injection/ServiceContainer.js | [lib/http/routes/guardRules.ts L16](../../../lib/http/routes/guardRules.ts#L16) | 未覆盖，仅验证导入语法 |
| <a id="I-60172279060b"></a>I-60172279060b | 静态 · ./modules/GuardModule.js | [lib/injection/ServiceContainer.ts L12](../../../lib/injection/ServiceContainer.ts#L12) | 未覆盖，仅验证导入语法 |
| <a id="I-ac458ebe4224"></a>I-ac458ebe4224 | 静态 · @alembic/core/guard | [lib/injection/modules/GuardModule.ts L12](../../../lib/injection/modules/GuardModule.ts#L12) | 未覆盖，仅验证导入语法 |
| <a id="I-de012b746695"></a>I-de012b746695 | 类型 · ../ServiceContainer.js | [lib/injection/modules/GuardModule.ts L23](../../../lib/injection/modules/GuardModule.ts#L23) | 未覆盖，仅验证导入语法 |

继续阅读　[Guard 与规则反馈](../17/README.md)
