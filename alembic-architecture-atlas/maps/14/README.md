---
{
  "id": "14",
  "title": "候选、审核与发布",
  "question": "审核已确认，哪些条目真的发布了？",
  "diagramId": "G-14",
  "viewType": "发布决策",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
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
    "13",
    "15",
    "16"
  ]
}
---

# 审核已确认，哪些条目真的发布了？

**单条请求看目标条目的写回执，批量请求在 `published` 中逐个找编号。** 控制器接受了确认标志，只能说明请求通过了这一步检查。

审核者同时提交了「普通网络请求应设置超时」和「长连接应定期保活」。假如第一个编号有回执，第二个返回 `null`，两个编号需要采取不同的后续动作。下图把单条请求和批量请求分开，方便对照。

<!-- diagram -->

## 图中术语

**准备度**是生产网关给某条知识的检索条件报告。**回执**是网关写入后返回的条目。**结果未知**描述调用者掌握的信息，不是知识生命周期状态。

## 单条发布要看三处

1. **可先查准备度。** `GET /api/v1/knowledge/:id/retrieval-readiness` 调用 `evaluateReadiness`。[读报告](#E-14-01)时一起看 `ready`、`violations` 和 `warnings`。测试中即使向量索引仍在等待，报告也可能是 `ready: true`。发布路由不要求客户端先发这个 GET。
2. **发布请求要确认。** `PATCH /api/v1/knowledge/:id/publish` 在请求体或查询参数中检查 `confirmed`。[缺少确认](#E-14-06)时返回 400，错误码为 `OPERATION_CONFIRMATION_REQUIRED`。通过后，路由才把编号和调用上下文交给生产网关。
3. **核对目标编号。** 服务返回条目后，路由尝试刷新检索，再把条目及 `publication.lifecycle` 写入响应。这里的 `active` 是单条成功响应附加的标签。需要确认最新状态时，还可按编号独立读取详情。

## 同一批次可以有不同结果

`POST /api/v1/knowledge/batch-publish` 接受 1 到 100 个非空编号。校验和确认通过后，处理器逐项调用发布网关，等所有结果返回后再汇总。`published` 里是条目对象，请取每个对象的 id 核对。[请求合同和实际遍历](#E-14-09)只使用传入的编号，不要依赖旧注释里的 autoApprovableOnly 来过滤条目。下列数字来自使用写回执替身的路由测试。

- **[一项成功，一项未知](#E-14-07)。** `successCount = 1`，`failureCount = 1`，`unknownCount = 1`，`partial = true`。保留成功项，只追查未确认编号。
- **[两项都未知](#E-14-08)。** `published` 为空，`unknownCount = 2`，`partial = false`。这时 `publication.confirmed` 仍可为真，不能据此给两个条目标记为发布成功。

`unknownWriteSummary` 只在出现缺回执错误时添加未知摘要。普通失败也会进入 `failed`。不要把 `partial` 当成所有批次通用的成功判据。

## 异常与恢复

[单条返回 `null`](#E-14-04) 时，路由报告 502 和 `KNOWLEDGE_WRITE_RECEIPT_UNAVAILABLE`，本次发布不会继续显式刷新。批量中的同一错误留在失败明细里，汇总之后仍会尝试刷新。**两个入口都要先回读未知项，不能把缺回执解释成写入已撤销。**

若网关因[准备度阻断](#E-14-05)而抛错，检查阻断项。路由不会切到旧服务绕过这项判断。文件与数据库读回不一致时，继续看[一致性排查](../15/README.md)。

## 设计取舍与职责边界

单条和批量都使用容器中的 `recipeProductionGateway`。宿主检查请求确认、收取回执并生成刷新报告，Core 包提供网关实现。这里解释人工发布，暂存期复核和严格生产的整库切换各有入口。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-14。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-14-01"></a>E-14-01 | 待审条目 → 准备度报告 · 读取条件 | [lib/http/routes/knowledge.ts L223](../../../lib/http/routes/knowledge.ts#L223) · [lib/http/routes/knowledge.ts L227](../../../lib/http/routes/knowledge.ts#L227) | 直接覆盖 [test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts L164](../../../test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts#L164) 提供方离线和索引待建都可以出现在 ready 为真的测试报告里。 |
| <a id="E-14-02"></a>E-14-02 | 待审条目 → 单条发布 · 请求确认 | [lib/http/entrypoint-safety.ts L5](../../../lib/http/entrypoint-safety.ts#L5) · [lib/http/routes/knowledge.ts L331](../../../lib/http/routes/knowledge.ts#L331) · [lib/injection/modules/KnowledgeEvolutionModule.ts L128](../../../lib/injection/modules/KnowledgeEvolutionModule.ts#L128) · [lib/injection/modules/KnowledgeEvolutionModule.ts L149](../../../lib/injection/modules/KnowledgeEvolutionModule.ts#L149) | 直接覆盖 [test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts L216](../../../test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts#L216) 路由测试验证已确认请求确实调用生产网关，并核对编号与调用上下文。 |
| <a id="E-14-03"></a>E-14-03 | 单条发布 → 有效回执 · 返回条目 | [lib/http/routes/knowledge.ts L340](../../../lib/http/routes/knowledge.ts#L340) | 直接覆盖 [test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts L222](../../../test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts#L222) 替身返回条目后，路由响应包含 active 与刷新报告。未在此断言中读回文件。 |
| <a id="E-14-04"></a>E-14-04 | 单条发布 → 结果未知 · 回执为 null | [lib/shared/knowledge-write-receipt.ts L32](../../../lib/shared/knowledge-write-receipt.ts#L32) · [lib/shared/knowledge-write-receipt.ts L4](../../../lib/shared/knowledge-write-receipt.ts#L4) · [lib/http/routes/knowledge.ts L690](../../../lib/http/routes/knowledge.ts#L690) | 直接覆盖 [test/unit/KnowledgeWriteReceiptBoundary.test.ts L75](../../../test/unit/KnowledgeWriteReceiptBoundary.test.ts#L75) 包含发布在内的参数化路由测试断言 unknown、requiresReadback 和 retryable 为假。 |
| <a id="E-14-05"></a>E-14-05 | 单条发布 → 发布被拒 · 准备度阻断 | [lib/http/routes/knowledge.ts L337](../../../lib/http/routes/knowledge.ts#L337) · [lib/http/routes/knowledge.ts L692](../../../lib/http/routes/knowledge.ts#L692) | 直接覆盖 [test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts L247](../../../test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts#L247) 注入 RETRIEVAL_READINESS_BLOCKED 后，断言没有改用 knowledgeService.publish。 |
| <a id="E-14-06"></a>E-14-06 | 待审条目 → 未请求写入 · 缺少确认 | [lib/http/routes/knowledge.ts L331](../../../lib/http/routes/knowledge.ts#L331) · [lib/http/entrypoint-safety.ts L17](../../../lib/http/entrypoint-safety.ts#L17) | 直接覆盖 [test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts L204](../../../test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts#L204) 没有确认的单条请求未调用发布方法。 |
| <a id="E-14-07"></a>E-14-07 | 批量请求 → 逐项汇总 · 分开结算 | [lib/shared/schemas/http-requests.ts L26](../../../lib/shared/schemas/http-requests.ts#L26) · [lib/shared/schemas/http-requests.ts L64](../../../lib/shared/schemas/http-requests.ts#L64) · [lib/http/routes/knowledge.ts L481](../../../lib/http/routes/knowledge.ts#L481) · [lib/http/routes/knowledge.ts L720](../../../lib/http/routes/knowledge.ts#L720) · [lib/shared/schemas/http-requests.ts L28](../../../lib/shared/schemas/http-requests.ts#L28) · [lib/http/routes/knowledge.ts L491](../../../lib/http/routes/knowledge.ts#L491) | 直接覆盖 [test/unit/KnowledgeWriteReceiptBoundary.test.ts L110](../../../test/unit/KnowledgeWriteReceiptBoundary.test.ts#L110) 已知与未知各一条时，计数为 1 成功、1 失败，失败详情明确写入未知。 |
| <a id="E-14-08"></a>E-14-08 | 逐项汇总 → 结果未知 · 全部缺回执 | [lib/http/routes/knowledge.ts L511](../../../lib/http/routes/knowledge.ts#L511) · [lib/http/routes/knowledge.ts L710](../../../lib/http/routes/knowledge.ts#L710) | 直接覆盖 [test/unit/KnowledgeWriteReceiptBoundary.test.ts L163](../../../test/unit/KnowledgeWriteReceiptBoundary.test.ts#L163) 全部未知的批量夹具明确断言 published 为空、unknownCount 为二、partial 为假。 |
| <a id="E-14-09"></a>E-14-09 | 逐项汇总 → 成功子集 · 逐条查编号 | [lib/http/routes/knowledge.ts L503](../../../lib/http/routes/knowledge.ts#L503) · [lib/http/routes/knowledge.ts L477](../../../lib/http/routes/knowledge.ts#L477) · [lib/shared/schemas/http-requests.ts L26](../../../lib/shared/schemas/http-requests.ts#L26) · [lib/shared/schemas/http-requests.ts L64](../../../lib/shared/schemas/http-requests.ts#L64) | 直接覆盖 [test/unit/KnowledgeWriteReceiptBoundary.test.ts L127](../../../test/unit/KnowledgeWriteReceiptBoundary.test.ts#L127) 测试比较 published 数组中成功条目的 id 和标题，并未把整个请求集合当成成功。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 只查了准备度 · ready 为真，报告里有索引警告 | [E-14-01](#E-14-01) | 直接覆盖 · [test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts L164](../../../test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts#L164)。提供方离线和索引待建都可以出现在 ready 为真的测试报告里。 |
| 单条成功 · 响应包含目标条目与 active 发布标记 | [E-14-02](#E-14-02) → [E-14-03](#E-14-03) | 直接覆盖 · [test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts L222](../../../test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts#L222)。替身返回条目后，路由响应包含 active 与刷新报告。未在此断言中读回文件。 |
| 回执缺失 · 单条发布返回 502，writeState 为 unknown | [E-14-02](#E-14-02) → [E-14-04](#E-14-04) | 直接覆盖 · [test/unit/KnowledgeWriteReceiptBoundary.test.ts L75](../../../test/unit/KnowledgeWriteReceiptBoundary.test.ts#L75)。包含发布在内的参数化路由测试断言 unknown、requiresReadback 和 retryable 为假。 |
| 未确认 · 入口返回 OPERATION_CONFIRMATION_REQUIRED | [E-14-06](#E-14-06) | 直接覆盖 · [test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts L204](../../../test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts#L204)。没有确认的单条请求未调用发布方法。 |
| 一项未知 · 两项中一项有回执，另一项返回 null | [E-14-07](#E-14-07) → [E-14-09](#E-14-09) | 直接覆盖 · [test/unit/KnowledgeWriteReceiptBoundary.test.ts L127](../../../test/unit/KnowledgeWriteReceiptBoundary.test.ts#L127)。测试比较 published 数组中成功条目的 id 和标题，并未把整个请求集合当成成功。 |
| 全部未知 · 成功数为零、unknownCount 为二、partial 为假 | [E-14-07](#E-14-07) → [E-14-08](#E-14-08) | 直接覆盖 · [test/unit/KnowledgeWriteReceiptBoundary.test.ts L163](../../../test/unit/KnowledgeWriteReceiptBoundary.test.ts#L163)。全部未知的批量夹具明确断言 published 为空、unknownCount 为二、partial 为假。 |
| 缺少未知摘要 · 只有普通失败，没有缺回执错误 | [E-14-07](#E-14-07) | 仅源码 · 未找到该条件的专门断言。unknownCount 为零时返回空对象。混合成功和未知的用例不覆盖这个分支。 |

继续阅读　[候选、审核与发布的文件依赖](../14/file-dependencies.md) · [模型与 Agent 执行](../13/README.md) · [Markdown 与 SQLite](../15/README.md) · [检索与向量索引](../16/README.md)
