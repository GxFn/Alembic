---
{
  "id": "21-files",
  "title": "端到端验收的文件依赖",
  "question": "验收失败时，应该从哪个服务查起？",
  "diagramId": "F-21",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/injection/modules/KnowledgeModule.ts",
    "bin/cli.ts",
    "lib/injection/modules/KnowledgeRetrievalModule.ts",
    "lib/injection/modules/GuardModule.ts",
    "lib/http/routes/guardRules.ts",
    "lib/injection/ServiceContainer.ts"
  ],
  "schemaPaths": [
    "lib/injection/ServiceMap.ts"
  ],
  "testPaths": [
    "test/unit/KnowledgeModuleFileFirst.test.ts",
    "test/integration/SearchPipeline.test.ts",
    "test/unit/GuardModuleFileFirst.test.ts",
    "test/e2e/FullPipeline.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "验收路径所引路径或导入变化"
  ],
  "sourceFingerprint": "a24b5b8996e345d40e777eba1a7af2ccbec1a12f76a696aa698cc70addc1800a",
  "related": [
    "21"
  ]
}
---

# 验收失败时，应该从哪个服务查起？

从 `ServiceContainer.ts` 展开知识与 Guard 的两条装配路径。知识查得出来和规则运行得起来需要不同实例。先找到结果的直接生产者，才能选择合适的验证位置。

<!-- diagram -->

## 图中术语

**装配**指为模块提供数据库、存储、引擎等依赖。**测试入口**是夹具实际调用的对象，可能是服务、引擎或者路由。图中只画生产模块间的直接依赖。

## 沿导入核对使用位置

- 正文同步问题，检查 `KnowledgeModule.ts` 中知识服务的文件写入器与仓库。对应测试先更新再同步，最终核对读库内容。
- 查询问题，沿 `KnowledgeModule.ts` 进入 [`KnowledgeRetrievalModule.ts`](#I-ed496b61df8d)。这是搜索引擎的装配点，验证返回编号还要看实际调用。
- 规则问题，查看 `GuardModule.ts` 中的 GuardService 和 GuardCheckEngine。规则服务还持有文件写入器。测试中的启停变化可以在同步之后再次检查。

## 从服务名称反查真实执行者

容器登记知识、搜索和 Guard 的创建工厂。选择 Core 搜索包的上游时，要区分创建检索器和使用数据库解包函数。两种依赖使用相同包名，服务行为却不同。

行为验收按正文编号、搜索结果编号和违规编号分开进行。测试夹具通过容器得到相同服务名，不足以证明三个用例使用同一个真实项目。

继续查证　[`unwrapRawDb`](#I-36b50396ddc0)

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-21。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-55a7034a3f72"></a>I-55a7034a3f72 | 静态 · @alembic/core/search | [lib/injection/ServiceContainer.ts L6](../../../lib/injection/ServiceContainer.ts#L6) | 未覆盖，仅验证导入语法 |
| <a id="I-60172279060b"></a>I-60172279060b | 静态 · ./modules/GuardModule.js | [lib/injection/ServiceContainer.ts L12](../../../lib/injection/ServiceContainer.ts#L12) | 未覆盖，仅验证导入语法 |
| <a id="I-3a46bcd76251"></a>I-3a46bcd76251 | 静态 · ./modules/KnowledgeModule.js | [lib/injection/ServiceContainer.ts L15](../../../lib/injection/ServiceContainer.ts#L15) | 未覆盖，仅验证导入语法 |
| <a id="I-ac458ebe4224"></a>I-ac458ebe4224 | 静态 · @alembic/core/guard | [lib/injection/modules/GuardModule.ts L12](../../../lib/injection/modules/GuardModule.ts#L12) | 未覆盖，仅验证导入语法 |
| <a id="I-36b50396ddc0"></a>I-36b50396ddc0 | 静态 · @alembic/core/search | [lib/injection/modules/GuardModule.ts L21](../../../lib/injection/modules/GuardModule.ts#L21) | 未覆盖，仅验证导入语法 |
| <a id="I-de012b746695"></a>I-de012b746695 | 类型 · ../ServiceContainer.js | [lib/injection/modules/GuardModule.ts L23](../../../lib/injection/modules/GuardModule.ts#L23) | 未覆盖，仅验证导入语法 |
| <a id="I-f630eef8df63"></a>I-f630eef8df63 | 类型 · ../ServiceContainer.js | [lib/injection/modules/KnowledgeModule.ts L23](../../../lib/injection/modules/KnowledgeModule.ts#L23) | 未覆盖，仅验证导入语法 |
| <a id="I-ed496b61df8d"></a>I-ed496b61df8d | 静态 · ./KnowledgeRetrievalModule.js | [lib/injection/modules/KnowledgeModule.ts L25](../../../lib/injection/modules/KnowledgeModule.ts#L25) | 未覆盖，仅验证导入语法 |
| <a id="I-b49037b271d3"></a>I-b49037b271d3 | 静态 · @alembic/core/search | [lib/injection/modules/KnowledgeRetrievalModule.ts L2](../../../lib/injection/modules/KnowledgeRetrievalModule.ts#L2) | 未覆盖，仅验证导入语法 |
| <a id="I-dd2297336765"></a>I-dd2297336765 | 类型 · ../ServiceContainer.js | [lib/injection/modules/KnowledgeRetrievalModule.ts L18](../../../lib/injection/modules/KnowledgeRetrievalModule.ts#L18) | 未覆盖，仅验证导入语法 |

继续阅读　[端到端验收](../21/README.md)
