---
{
  "id": "14-files",
  "title": "候选、审核与发布的文件依赖",
  "question": "发布请求经过哪些文件，回执在哪里检查？",
  "diagramId": "F-14",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/http/routes/knowledge.ts",
    "lib/http/entrypoint-safety.ts",
    "lib/injection/modules/KnowledgeEvolutionModule.ts",
    "lib/shared/knowledge-write-receipt.ts",
    "lib/shared/schemas/http-requests.ts",
    "lib/http/middleware/validate.ts",
    "lib/injection/ServiceContainer.ts",
    "lib/injection/modules/KnowledgeModule.ts"
  ],
  "schemaPaths": [
    "lib/shared/schemas/http-requests.ts",
    "lib/shared/knowledge-write-receipt.ts"
  ],
  "testPaths": [
    "test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts",
    "test/unit/KnowledgeWriteReceiptBoundary.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "发布决策所引路径或导入变化"
  ],
  "sourceFingerprint": "382655b1257f98e2efa55089d19810269c3163fed0d4b2f29af83821f5236e91",
  "related": [
    "14"
  ]
}
---

# 发布请求经过哪些文件，回执在哪里检查？

首查 `lib/http/routes/knowledge.ts`。同一个文件里既有只读准备度查询，也有单条与批量发布。两种写入共享回执检查，但处理失败的粒度不同。

<!-- diagram -->

## 图中术语

**实线**表示存在运行时引用，**虚线**表示该方向只有类型引用。导入图保留实际文件关系。按服务名查找的对象，需要继续核对注册点。

## 沿导入追三条线

- **确认请求。** [`entrypoint-safety.ts`](#I-4d378c6d5d66) 接受确认标志。批量入口额外通过 `validate.ts` 应用 `http-requests.ts` 中的 `BatchPublishBody`。
- **确认结果。** [`knowledge-write-receipt.ts`](#I-0c2ce0063a75) 只对明确的 `null` 抛出缺回执错误。单条入口交给专用错误处理，批量入口把各项结算为成功或失败。
- **定位实现。** `ServiceContainer.ts` 注册知识模块，`KnowledgeModule.ts` 再接入 [`KnowledgeEvolutionModule.ts`](#I-6c25bf02016e)。后者使用 Core 公开构造器，把知识服务和数据根交给生产网关。

## 如何用同一套导入区别单条和批量？

在 knowledge.ts 中查 requireKnowledgeWriteReceipt 的使用行。单条发布由路由直接等待，批量发布在每项异步操作里核对，再由 allSettled 汇总。共享工具函数只统一回执要求。

容器中的 recipeProductionGateway 来自演化模块的注册。准备度读取、发布写入和索引刷新都是不同调用。写回执缺失时，沿错误对象的消费位置追查具体响应。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-14。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-4881f6d4db5e"></a>I-4881f6d4db5e | 静态 · #shared/schemas/http-requests.js | [lib/http/routes/knowledge.ts L9](../../../lib/http/routes/knowledge.ts#L9) | 未覆盖，仅验证导入语法 |
| <a id="I-2835eb5cca9d"></a>I-2835eb5cca9d | 静态 · ../../injection/ServiceContainer.js | [lib/http/routes/knowledge.ts L17](../../../lib/http/routes/knowledge.ts#L17) | 未覆盖，仅验证导入语法 |
| <a id="I-0c2ce0063a75"></a>I-0c2ce0063a75 | 静态 · ../../shared/knowledge-write-receipt.js | [lib/http/routes/knowledge.ts L18](../../../lib/http/routes/knowledge.ts#L18) | 未覆盖，仅验证导入语法 |
| <a id="I-4d378c6d5d66"></a>I-4d378c6d5d66 | 静态 · ../entrypoint-safety.js | [lib/http/routes/knowledge.ts L22](../../../lib/http/routes/knowledge.ts#L22) | 未覆盖，仅验证导入语法 |
| <a id="I-47b50d685ea3"></a>I-47b50d685ea3 | 静态 · ../middleware/validate.js | [lib/http/routes/knowledge.ts L23](../../../lib/http/routes/knowledge.ts#L23) | 未覆盖，仅验证导入语法 |
| <a id="I-3a46bcd76251"></a>I-3a46bcd76251 | 静态 · ./modules/KnowledgeModule.js | [lib/injection/ServiceContainer.ts L15](../../../lib/injection/ServiceContainer.ts#L15) | 未覆盖，仅验证导入语法 |
| <a id="I-eeabc8e3bd51"></a>I-eeabc8e3bd51 | 静态 · @alembic/core/knowledge | [lib/injection/modules/KnowledgeEvolutionModule.ts L13](../../../lib/injection/modules/KnowledgeEvolutionModule.ts#L13) | 未覆盖，仅验证导入语法 |
| <a id="I-52416d7f2a0b"></a>I-52416d7f2a0b | 类型 · ../ServiceContainer.js | [lib/injection/modules/KnowledgeEvolutionModule.ts L20](../../../lib/injection/modules/KnowledgeEvolutionModule.ts#L20) | 未覆盖，仅验证导入语法 |
| <a id="I-6fc4d6ff9582"></a>I-6fc4d6ff9582 | 混合 · @alembic/core/knowledge | [lib/injection/modules/KnowledgeModule.ts L6](../../../lib/injection/modules/KnowledgeModule.ts#L6) | 未覆盖，仅验证导入语法 |
| <a id="I-f630eef8df63"></a>I-f630eef8df63 | 类型 · ../ServiceContainer.js | [lib/injection/modules/KnowledgeModule.ts L23](../../../lib/injection/modules/KnowledgeModule.ts#L23) | 未覆盖，仅验证导入语法 |
| <a id="I-6c25bf02016e"></a>I-6c25bf02016e | 静态 · ./KnowledgeEvolutionModule.js | [lib/injection/modules/KnowledgeModule.ts L24](../../../lib/injection/modules/KnowledgeModule.ts#L24) | 未覆盖，仅验证导入语法 |

继续阅读　[候选、审核与发布](../14/README.md)
