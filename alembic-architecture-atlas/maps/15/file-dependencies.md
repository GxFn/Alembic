---
{
  "id": "15-files",
  "title": "Markdown 与 SQLite的文件依赖",
  "question": "从更新接口追到文件写入器与同步器",
  "diagramId": "F-15",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/shared/schemas/http-requests.ts",
    "lib/http/routes/knowledge.ts",
    "lib/injection/modules/KnowledgeModule.ts",
    "lib/shared/knowledge-write-receipt.ts",
    "lib/http/middleware/errorHandler.ts",
    "bin/cli.ts",
    "lib/Bootstrap.ts",
    "lib/http/middleware/validate.ts",
    "lib/injection/ServiceContainer.ts"
  ],
  "schemaPaths": [
    "lib/shared/schemas/http-requests.ts",
    "config/default.json",
    "lib/shared/knowledge-write-receipt.ts"
  ],
  "testPaths": [
    "test/unit/KnowledgeModuleFileFirst.test.ts",
    "test/unit/KnowledgeWriteReceiptBoundary.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "恢复决策所引路径或导入变化"
  ],
  "sourceFingerprint": "49001584ef8cdca078a745be882835cfb072c015d0f87fe9c1fd3c809604aca4",
  "related": [
    "15"
  ]
}
---

# 从更新接口追到文件写入器与同步器

同一份 Markdown 要沿两条入口核对。更新从 `knowledge.ts` 进入服务。同步由 `cli.ts` 独立发起。选择 Core 知识包，比较这两条路线使用的类名。

<!-- diagram -->

## 图中术语

**文件写入器**将知识投影成文件。**同步器**以已有文件协调读库。两者被不同的调用方取得，画布只画直接导入。

## 沿导入核对使用位置

1. 在 `knowledge.ts` 查 [`UpdateKnowledgeBody`](#I-4881f6d4db5e)、`validate` 和 `requireKnowledgeWriteReceipt`。请求缺少有效字段与服务返回 null 发生在调用前后两个位置。
2. 在 `KnowledgeModule.ts` 找 `new KnowledgeService`。该构造器接收仓库、文件写入器、来源解析器和事件总线。具体跨介质写入算法由 Core 提供。
3. 在 `cli.ts` 搜 [`KnowledgeSyncService`](#I-6e750f3d2409)。动态导入只在相应命令执行时加载。数据库来自容器，检查解析出的项目目录是否与 HTTP 使用的一致。

## 更新和同步为什么没有直接调用边？

知识模块向 KnowledgeService 同时传入仓库与文件写入器。同步命令则自己取得 KnowledgeSyncService 和目标数据库。两条路径会处理同一份知识，各自从不同文件进入。

检查文件已写但读库失败时，先按编号对照文件和库中对象。空回执由宿主单独编码。不能用导入图证明两者之间存在原子事务，也不能据此推断命令自动运行了同步。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-15。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-6e750f3d2409"></a>I-6e750f3d2409 | 动态 · @alembic/core/knowledge · alembic sync | [bin/cli.ts L2025](../../../bin/cli.ts#L2025) | 未覆盖，仅验证导入语法 |
| <a id="I-e3297f42efea"></a>I-e3297f42efea | 动态 · ../lib/Bootstrap.js · initBootstrap | [bin/cli.ts L2157](../../../bin/cli.ts#L2157) | 未覆盖，仅验证导入语法 |
| <a id="I-98b0e1b937cb"></a>I-98b0e1b937cb | 动态 · ../lib/Bootstrap.js · initContainer | [bin/cli.ts L2178](../../../bin/cli.ts#L2178) | 未覆盖，仅验证导入语法 |
| <a id="I-40f9e2252f10"></a>I-40f9e2252f10 | 动态 · ../lib/injection/ServiceContainer.js · initContainer | [bin/cli.ts L2182](../../../bin/cli.ts#L2182) | 未覆盖，仅验证导入语法 |
| <a id="I-4881f6d4db5e"></a>I-4881f6d4db5e | 静态 · #shared/schemas/http-requests.js | [lib/http/routes/knowledge.ts L9](../../../lib/http/routes/knowledge.ts#L9) | 未覆盖，仅验证导入语法 |
| <a id="I-2835eb5cca9d"></a>I-2835eb5cca9d | 静态 · ../../injection/ServiceContainer.js | [lib/http/routes/knowledge.ts L17](../../../lib/http/routes/knowledge.ts#L17) | 未覆盖，仅验证导入语法 |
| <a id="I-0c2ce0063a75"></a>I-0c2ce0063a75 | 静态 · ../../shared/knowledge-write-receipt.js | [lib/http/routes/knowledge.ts L18](../../../lib/http/routes/knowledge.ts#L18) | 未覆盖，仅验证导入语法 |
| <a id="I-47b50d685ea3"></a>I-47b50d685ea3 | 静态 · ../middleware/validate.js | [lib/http/routes/knowledge.ts L23](../../../lib/http/routes/knowledge.ts#L23) | 未覆盖，仅验证导入语法 |
| <a id="I-3a46bcd76251"></a>I-3a46bcd76251 | 静态 · ./modules/KnowledgeModule.js | [lib/injection/ServiceContainer.ts L15](../../../lib/injection/ServiceContainer.ts#L15) | 未覆盖，仅验证导入语法 |
| <a id="I-6fc4d6ff9582"></a>I-6fc4d6ff9582 | 混合 · @alembic/core/knowledge | [lib/injection/modules/KnowledgeModule.ts L6](../../../lib/injection/modules/KnowledgeModule.ts#L6) | 未覆盖，仅验证导入语法 |
| <a id="I-f630eef8df63"></a>I-f630eef8df63 | 类型 · ../ServiceContainer.js | [lib/injection/modules/KnowledgeModule.ts L23](../../../lib/injection/modules/KnowledgeModule.ts#L23) | 未覆盖，仅验证导入语法 |

继续阅读　[Markdown 与 SQLite](../15/README.md)
