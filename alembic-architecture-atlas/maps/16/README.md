---
{
  "id": "16",
  "title": "检索与向量索引",
  "question": "搜到了内容，怎样确认这次用了语义检索？",
  "diagramId": "G-16",
  "viewType": "检索数据流",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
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
    "14",
    "15",
    "17"
  ]
}
---

# 搜到了内容，怎样确认这次用了语义检索？

**先看这次查询的 `searchMeta`，再对照发布时的 `searchFreshness`。** 前者描述一次请求，后者只记录发布之后尝试了哪些维护动作。

同事用「请求最长能等多久」找到了「普通请求设置超时」。即使向量服务可用，返回的结果也可能只来自关键词。先核对命中的是哪条记录，再核对它怎样被找出来。

<!-- diagram -->

## 图中术语

**嵌入**把文本转换成向量。**稀疏检索**根据词项等信号匹配。**RRF** 按各路排名融合结果，名称中出现 RRF 不能证明其中包含向量结果。图中两组箭头分别说明发布后维护和独立查询。

## 正常路径与成功判据

1. **核对入口。** HTTP 的 GET 用 `q`，POST 优先用 `query`，也接受 `q`。两者[默认 `keyword`](#E-16-08)。CLI 默认 `auto`，直接调用搜索引擎。比较结果前先把入口、项目、词和模式对齐。
2. **核对条目。** 直接查询时查看 `data.items` 是否含目标编号。服务接收[显式过滤条件](#E-16-03)。`filterOnly` 在这里表示存在筛选字段，即使请求同时带查询词也能为真。
3. **核对实际使用。** 对照 `requestedMode` 与 `actualMode`，分别读取 `semanticUsed` 和 `vectorUsed`。优先采用 Core 返回的布尔值。缺失时，前者按模式名兼容推断，后者查看结果项有无向量或语义分数，证据强度低于明确返回值。

**比较两次请求时，先看真正传给引擎的参数。** GET 同时接受顶层 `tags` 与 `tag`，POST 合同也声明了这两项，但处理器只从顶层转发 `tags`。直接搜索没有显式传入 `page`；兼容查询另传分页。仅按请求体或回显字段对照，可能漏掉这层差别。

[一组测试响应](#E-16-04)请求了 semantic，嵌入失败后仍返回稀疏结果。两个使用标志均为假，另一项 [vector.available](#E-16-07) 却为真。可用性描述当前索引和提供方，不能替本次查询作证。

## 异常与恢复

**引擎返回降级结果。** 先查 `fallbackReason` 或 `degradedReason`。若有回退原因，或者请求 semantic 但未实际使用语义检索，直接查询的报告就会标记降级。

**[主路径抛错](#E-16-05)。** 路由会另查知识或规则服务。此时看 `searchMeta.actualMode = legacy-fallback`。外层 `data.mode` 仍是请求值，且只有请求 semantic 才把兼容报告的 `degraded` 标为真。不能只读这个布尔值。

兼容查询传入查询词和分页，报告里的 `appliedFilters` 仍可能回显请求条件。若 `type=all`，同一知识页会同时进入 `recipes` 和 `candidates`，`totalResults` [按组相加](#E-16-06)。使用每组实际返回的编号验收，别把总数当成不同条目的数量。

## 发布后还要检查什么

[索引强刷](#E-16-01)与[向量协调](#E-16-02)分开记账。先看是否尝试，再看是否完成和错误信息。`missingQueued = 1` 表示有一项排队，缺少编号时，无法知道它是不是刚发布的那一条。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-16。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-16-01"></a>E-16-01 | 发布完成 → 索引结果 · 强制刷新 | [lib/http/routes/knowledge.ts L340](../../../lib/http/routes/knowledge.ts#L340) · [lib/http/routes/knowledge.ts L737](../../../lib/http/routes/knowledge.ts#L737) | 直接覆盖 [test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts L221](../../../test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts#L221) 已确认的单条发布调用了带 force 的刷新方法。异常记录分支依据路由实现。 |
| <a id="E-16-02"></a>E-16-02 | 发布完成 → 向量结果 · 协调缺失项 | [lib/http/routes/knowledge.ts L763](../../../lib/http/routes/knowledge.ts#L763) | 直接覆盖 [test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts L222](../../../test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts#L222) 测试响应同时包含 active、reconciled 为真和 missingQueued 为一。 |
| <a id="E-16-03"></a>E-16-03 | 查询请求 → 直接检索 · 传递显式条件 | [lib/shared/schemas/http-requests.ts L176](../../../lib/shared/schemas/http-requests.ts#L176) · [lib/http/routes/search.ts L129](../../../lib/http/routes/search.ts#L129) · [lib/http/routes/search.ts L151](../../../lib/http/routes/search.ts#L151) · [lib/shared/search-filters.ts L24](../../../lib/shared/search-filters.ts#L24) · [lib/http/routes/search.ts L181](../../../lib/http/routes/search.ts#L181) · [lib/injection/modules/KnowledgeRetrievalModule.ts L23](../../../lib/injection/modules/KnowledgeRetrievalModule.ts#L23) | 直接覆盖 [test/unit/SearchRouteTelemetry.test.ts L217](../../../test/unit/SearchRouteTelemetry.test.ts#L217) 测试比对 POST 传入的复数 tags、语言、范围和排名等选项，不包含单数 tag，也未断言页码。 |
| <a id="E-16-04"></a>E-16-04 | 直接检索 → 查询报告 · 读取查询证据 | [lib/http/routes/search.ts L371](../../../lib/http/routes/search.ts#L371) · [lib/http/routes/search.ts L400](../../../lib/http/routes/search.ts#L400) · [lib/http/routes/search.ts L570](../../../lib/http/routes/search.ts#L570) | 直接覆盖 [test/unit/SearchRouteTelemetry.test.ts L151](../../../test/unit/SearchRouteTelemetry.test.ts#L151) 模拟嵌入失败，断言实际模式为 sparse-rrf，semanticUsed 与 vectorUsed 均为假。 |
| <a id="E-16-05"></a>E-16-05 | 直接检索 → 兼容查询 · 主路径抛错 | [lib/http/routes/search.ts L197](../../../lib/http/routes/search.ts#L197) · [lib/http/routes/search.ts L429](../../../lib/http/routes/search.ts#L429) | 直接覆盖 [test/unit/SearchRouteTelemetry.test.ts L281](../../../test/unit/SearchRouteTelemetry.test.ts#L281) 让搜索引擎抛错并请求 semantic，断言兼容模式、降级原因和未使用向量。 |
| <a id="E-16-06"></a>E-16-06 | 兼容查询 → 分组结果 · 分组并求和 | [lib/http/routes/search.ts L248](../../../lib/http/routes/search.ts#L248) · [lib/http/routes/search.ts L283](../../../lib/http/routes/search.ts#L283) · [lib/http/routes/search.ts L321](../../../lib/http/routes/search.ts#L321) · [lib/http/routes/search.ts L347](../../../lib/http/routes/search.ts#L347) · [lib/http/routes/search.ts L440](../../../lib/http/routes/search.ts#L440) | 未覆盖  降级测试使用空页，无法证明非空分组是不是去重。此处只按分组赋值与求和实现解释。 |
| <a id="E-16-07"></a>E-16-07 | 查询报告 → 向量可用性 · 另读统计 | [lib/http/routes/search.ts L419](../../../lib/http/routes/search.ts#L419) · [lib/http/routes/search.ts L497](../../../lib/http/routes/search.ts#L497) · [lib/http/routes/search.ts L373](../../../lib/http/routes/search.ts#L373) | 直接覆盖 [test/unit/SearchRouteTelemetry.test.ts L160](../../../test/unit/SearchRouteTelemetry.test.ts#L160) 同一降级用例中，向量能力仍被标为可用。 |
| <a id="E-16-08"></a>E-16-08 | HTTP 参数 → 查询请求 · 填默认模式 | [lib/shared/schemas/http-requests.ts L154](../../../lib/shared/schemas/http-requests.ts#L154) · [lib/shared/schemas/http-requests.ts L174](../../../lib/shared/schemas/http-requests.ts#L174) · [bin/cli.ts L1317](../../../bin/cli.ts#L1317) | 直接覆盖 [test/integration/ZodSchemas.test.ts L241](../../../test/integration/ZodSchemas.test.ts#L241) GET 合同断言缺省 mode 为 keyword。POST 和 CLI 的默认值按对应声明核对。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 索引报错 · 已收到发布回执，searchIndex.error 存在 | [E-16-01](#E-16-01) | 仅源码 · 未找到该条件的专门断言。成功刷新夹具不验证异常。此处依据 catch 写入 searchIndex.error 的语句。 |
| 向量排队 · reconciled 为真，missingQueued 大于零 | [E-16-02](#E-16-02) | 直接覆盖 · [test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts L222](../../../test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts#L222)。测试响应同时包含 active、reconciled 为真和 missingQueued 为一。 |
| 语义降级 · 请求 semantic，结果非空，semanticUsed 和 vectorUsed 均为假 | [E-16-08](#E-16-08) → [E-16-03](#E-16-03) → [E-16-04](#E-16-04) | 直接覆盖 · [test/unit/SearchRouteTelemetry.test.ts L151](../../../test/unit/SearchRouteTelemetry.test.ts#L151)。模拟嵌入失败，断言实际模式为 sparse-rrf，semanticUsed 与 vectorUsed 均为假。 |
| 兼容模式 · 实际模式为 legacy-fallback | [E-16-08](#E-16-08) → [E-16-03](#E-16-03) → [E-16-05](#E-16-05) | 直接覆盖 · [test/unit/SearchRouteTelemetry.test.ts L281](../../../test/unit/SearchRouteTelemetry.test.ts#L281)。让搜索引擎抛错并请求 semantic，断言兼容模式、降级原因和未使用向量。 |
| 重复计数 · type 为 all，知识服务返回一条，规则为空 | [E-16-08](#E-16-08) → [E-16-03](#E-16-03) → [E-16-05](#E-16-05) → [E-16-06](#E-16-06) | 仅源码 · 未找到该条件的专门断言。降级测试使用空页，无法证明非空分组是不是去重。此处只按分组赋值与求和实现解释。 |

继续阅读　[检索与向量索引的文件依赖](../16/file-dependencies.md) · [候选、审核与发布](../14/README.md) · [Markdown 与 SQLite](../15/README.md) · [Guard 与规则反馈](../17/README.md)
