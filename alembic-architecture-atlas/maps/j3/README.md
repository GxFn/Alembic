---
{
  "id": "j3",
  "title": "从候选到实际消费",
  "question": "审核者点了发布，接手的同事怎样验收？",
  "diagramId": "G-j3",
  "viewType": "运行时序",
  "truthKind": "教学推演 · 生产路径与夹具分列",
  "reviewDepth": "关键路径与分支逐条复核",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/http/routes/knowledge.ts",
    "lib/http/entrypoint-safety.ts",
    "lib/shared/knowledge-write-receipt.ts",
    "lib/http/routes/search.ts"
  ],
  "schemaPaths": [
    "lib/shared/knowledge-write-receipt.ts",
    "lib/shared/schemas/http-requests.ts"
  ],
  "testPaths": [
    "test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts",
    "test/unit/KnowledgeWriteReceiptBoundary.test.ts",
    "test/integration/SearchPipeline.test.ts",
    "test/unit/SearchRouteTelemetry.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "运行时序所引路径或导入变化"
  ],
  "sourceFingerprint": "8b6ec2c6d6d3662c570c9a578728a3a67b8caad3e7b0c1d6ddfbf6ab527c18d1",
  "related": [
    "14",
    "15",
    "16",
    "17"
  ]
}
---

# 审核者点了发布，接手的同事怎样验收？

**交接时先记下项目与知识编号。** 同名标题可以出现在不同条目里，旧条目也可能排在查询结果的第一位。

假设审核者调整了超时约定，明确只适用于普通请求。另一位同事要确认新版本既能被找到，也保留了这条适用条件。图中按操作顺序排列几个独立请求，回读和查询由人发起。

<!-- diagram -->

## 图中术语

**知识路由**处理详情、准备度与发布请求。**生产网关**是宿主调用的知识生产接口。**检索服务**在图中合并了 HTTP 搜索入口、引擎和维护接口。图上先读准备度是一种审阅选择，没有强制要求客户端预先调用。

## 正常路径与成功判据

1. 审核者可先查[准备度](#E-J3-01)。确认适用范围和来源后，按原编号发出单条发布请求。核对返回条目与 `publication`，保留[刷新报告](#E-J3-06)。
2. 交接时用 `GET /api/v1/knowledge/:id` [读回详情](#E-J3-07)。正文仍应限定为普通请求。来源标注缺席时，回到实际来源核查。
3. 查询者先用「超时」按关键词检索，比较编号。再用「最长能等多久」请求语义查询。分别记录命中结果、`actualMode`、`semanticUsed` 与 `vectorUsed`。先对齐项目与筛选条件。跨 GET 和 POST 比较时，注意[顶层 tag 和 tags 的处理不同](../16/README.md)。

## 异常与恢复

**[没有发布回执](#E-J3-05)**时，先按编号回读，不能重发写入来试探结果。**正文已更新、搜索仍旧**时，查看 `searchIndex.error` 以及向量维护报告。**能命中但实际未用语义**时，检查[模式与降级原因](#E-J3-08)，不要重复发布。

## 设计取舍与职责边界

受控路由测试验证了发布与维护的字段。另一个独立引擎测试用 URLSession 查找预置条目。它们没有共同创建或发布本例的超时约定。若还希望编辑器报告违规，需要另行[验证规则](../17/README.md)。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-j3。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-J3-01"></a>E-J3-01 | 知识路由 → 生产网关 · 读准备度 | [lib/http/routes/knowledge.ts L223](../../../lib/http/routes/knowledge.ts#L223) | 直接覆盖 [test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts L134](../../../test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts#L134) 路由测试核对 evaluateReadiness 收到请求中的目标编号。 |
| <a id="E-J3-02"></a>E-J3-02 | 知识路由 → 生产网关 · 确认并发布 | [lib/http/entrypoint-safety.ts L13](../../../lib/http/entrypoint-safety.ts#L13) · [lib/http/routes/knowledge.ts L331](../../../lib/http/routes/knowledge.ts#L331) · [lib/http/routes/knowledge.ts L337](../../../lib/http/routes/knowledge.ts#L337) | 直接覆盖 [test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts L216](../../../test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts#L216) 模拟网关明确收到了发布目标与操作上下文。 |
| <a id="E-J3-05"></a>E-J3-05 | 生产网关 → 知识路由 · 返回写回执 | [lib/shared/knowledge-write-receipt.ts L32](../../../lib/shared/knowledge-write-receipt.ts#L32) · [lib/http/routes/knowledge.ts L340](../../../lib/http/routes/knowledge.ts#L340) | 间接覆盖 [test/unit/KnowledgeWriteReceiptBoundary.test.ts L91](../../../test/unit/KnowledgeWriteReceiptBoundary.test.ts#L91) 缺回执反例断言没有调用刷新方法。有效回执分支另查第 4 步的成功报告。 |
| <a id="E-J3-03"></a>E-J3-03 | 知识路由 → 检索服务 · 维护索引 | [lib/http/routes/knowledge.ts L748](../../../lib/http/routes/knowledge.ts#L748) · [lib/http/routes/knowledge.ts L763](../../../lib/http/routes/knowledge.ts#L763) | 直接覆盖 [test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts L222](../../../test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts#L222) 路由测试验证两个维护标志与一个待排队数量，未断言真实向量写入。 |
| <a id="E-J3-06"></a>E-J3-06 | 知识路由 → 审核者 · 返回发布结果 | [lib/http/routes/knowledge.ts L345](../../../lib/http/routes/knowledge.ts#L345) | 直接覆盖 [test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts L222](../../../test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts#L222) 测试检查控制器确认、active 标签与检索刷新字段。 |
| <a id="E-J3-07"></a>E-J3-07 | 审核者 → 知识路由 · 另行回读 | [lib/http/routes/knowledge.ts L260](../../../lib/http/routes/knowledge.ts#L260) · [lib/http/routes/knowledge.ts L67](../../../lib/http/routes/knowledge.ts#L67) | 未覆盖  未找到把同一次单条发布与下一次 HTTP 详情查询串联的断言。此步为建议的验收操作。 |
| <a id="E-J3-04"></a>E-J3-04 | 查询者 → 检索服务 · 按词检索 | [lib/http/routes/search.ts L129](../../../lib/http/routes/search.ts#L129) · [lib/http/routes/search.ts L197](../../../lib/http/routes/search.ts#L197) | 间接覆盖 [test/integration/SearchPipeline.test.ts L243](../../../test/integration/SearchPipeline.test.ts#L243) 引擎的独立关键词夹具验证 URLSession 命中 se-1，未复用刚发布的记录。 |
| <a id="E-J3-08"></a>E-J3-08 | 检索服务 → 查询者 · 对照实际模式 | [lib/http/routes/search.ts L371](../../../lib/http/routes/search.ts#L371) · [lib/http/routes/search.ts L400](../../../lib/http/routes/search.ts#L400) · [lib/http/routes/search.ts L539](../../../lib/http/routes/search.ts#L539) | 直接覆盖 [test/unit/SearchRouteTelemetry.test.ts L151](../../../test/unit/SearchRouteTelemetry.test.ts#L151) 路由夹具断言请求 semantic，但因嵌入失败没有语义或向量参与。 |

继续阅读　[候选、审核与发布](../14/README.md) · [Markdown 与 SQLite](../15/README.md) · [检索与向量索引](../16/README.md) · [Guard 与规则反馈](../17/README.md)
