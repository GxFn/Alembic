---
{
  "id": "16-files",
  "title": "检索与向量索引的文件依赖",
  "question": "直接检索、向量能力和兼容查询分别在哪？",
  "diagramId": "F-16",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/http/routes/knowledge.ts",
    "lib/shared/schemas/http-requests.ts",
    "lib/http/routes/search.ts",
    "lib/shared/search-filters.ts",
    "lib/injection/modules/KnowledgeRetrievalModule.ts",
    "bin/cli.ts",
    "lib/http/HttpServer.ts",
    "lib/injection/ServiceContainer.ts",
    "lib/injection/modules/KnowledgeModule.ts"
  ],
  "schemaPaths": [
    "lib/shared/schemas/http-requests.ts",
    "lib/shared/search-filters.ts"
  ],
  "testPaths": [
    "test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts",
    "test/unit/SearchRouteTelemetry.test.ts",
    "test/integration/ZodSchemas.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "检索数据流所引路径或导入变化"
  ],
  "sourceFingerprint": "2f9b0894304cc2318daedf00700917b8b868034224a7f7c601e580f536c2ba70",
  "related": [
    "16"
  ]
}
---

# 直接检索、向量能力和兼容查询分别在哪？

在 `HttpServer.ts` 看到搜索路由之后，先追请求实际用到的过滤条件，再看容器怎样提供引擎。查某次查询是否降级，重点在 `search.ts` 里的两种返回格式。

<!-- diagram -->

## 图中术语

**请求合同**约束可传入的字段。**检索器**负责根据输入找候选。文件箭头指向被引用模块，服务名由容器解析。

## 沿导入核对使用位置

- [`http-requests.ts`](#I-aaf7fd2a88ab) 声明 GET 与 POST 的约束。[`search-filters.ts`](#I-fb5f294d75fa) 对字符串和数组筛选值做归一化。顶层值优先于嵌套 filters。
- 从 `ServiceContainer.ts` 追到 `KnowledgeModule.ts`，再看 [`KnowledgeRetrievalModule.ts`](#I-ed496b61df8d)。工厂把数据库、查询向量接口、存储和混合检索器交给 Core 引擎。
- 同一个搜索包也提供类型和数据库辅助函数。点选导入成员，再判断当前文件是否真正执行搜索。

## 数据源和搜索入口为什么相隔几个文件？

search.ts 读取请求参数并通过容器取 searchEngine。KnowledgeRetrievalModule 构造引擎时注入独立向量提供方与混合检索器。文件中出现搜索包类型，不等于该文件会构造引擎。

直接查询与兼容查询都写在路由文件内。后者另取知识和规则服务。查看具体成员和调用行，可区分转交的 filters 与真正进入调用的字段。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-16。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-b6a083f7d289"></a>I-b6a083f7d289 | 静态 · ../injection/ServiceContainer.js | [lib/http/HttpServer.ts L16](../../../lib/http/HttpServer.ts#L16) | 未覆盖，仅验证导入语法 |
| <a id="I-9a4a682dbfa3"></a>I-9a4a682dbfa3 | 静态 · ./routes/search.js | [lib/http/HttpServer.ts L42](../../../lib/http/HttpServer.ts#L42) | 未覆盖，仅验证导入语法 |
| <a id="I-7f4b7b0a3b96"></a>I-7f4b7b0a3b96 | 类型 · @alembic/core/search | [lib/http/routes/search.ts L7](../../../lib/http/routes/search.ts#L7) | 未覆盖，仅验证导入语法 |
| <a id="I-59cbcd566940"></a>I-59cbcd566940 | 静态 · ../../injection/ServiceContainer.js | [lib/http/routes/search.ts L11](../../../lib/http/routes/search.ts#L11) | 未覆盖，仅验证导入语法 |
| <a id="I-aaf7fd2a88ab"></a>I-aaf7fd2a88ab | 静态 · ../../shared/schemas/http-requests.js | [lib/http/routes/search.ts L13](../../../lib/http/routes/search.ts#L13) | 未覆盖，仅验证导入语法 |
| <a id="I-fb5f294d75fa"></a>I-fb5f294d75fa | 混合 · ../../shared/search-filters.js | [lib/http/routes/search.ts L20](../../../lib/http/routes/search.ts#L20) | 未覆盖，仅验证导入语法 |
| <a id="I-55a7034a3f72"></a>I-55a7034a3f72 | 静态 · @alembic/core/search | [lib/injection/ServiceContainer.ts L6](../../../lib/injection/ServiceContainer.ts#L6) | 未覆盖，仅验证导入语法 |
| <a id="I-3a46bcd76251"></a>I-3a46bcd76251 | 静态 · ./modules/KnowledgeModule.js | [lib/injection/ServiceContainer.ts L15](../../../lib/injection/ServiceContainer.ts#L15) | 未覆盖，仅验证导入语法 |
| <a id="I-f630eef8df63"></a>I-f630eef8df63 | 类型 · ../ServiceContainer.js | [lib/injection/modules/KnowledgeModule.ts L23](../../../lib/injection/modules/KnowledgeModule.ts#L23) | 未覆盖，仅验证导入语法 |
| <a id="I-ed496b61df8d"></a>I-ed496b61df8d | 静态 · ./KnowledgeRetrievalModule.js | [lib/injection/modules/KnowledgeModule.ts L25](../../../lib/injection/modules/KnowledgeModule.ts#L25) | 未覆盖，仅验证导入语法 |
| <a id="I-b49037b271d3"></a>I-b49037b271d3 | 静态 · @alembic/core/search | [lib/injection/modules/KnowledgeRetrievalModule.ts L2](../../../lib/injection/modules/KnowledgeRetrievalModule.ts#L2) | 未覆盖，仅验证导入语法 |
| <a id="I-dd2297336765"></a>I-dd2297336765 | 类型 · ../ServiceContainer.js | [lib/injection/modules/KnowledgeRetrievalModule.ts L18](../../../lib/injection/modules/KnowledgeRetrievalModule.ts#L18) | 未覆盖，仅验证导入语法 |

继续阅读　[检索与向量索引](../16/README.md)
