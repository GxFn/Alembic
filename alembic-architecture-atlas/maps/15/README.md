---
{
  "id": "15",
  "title": "Markdown 与 SQLite",
  "question": "文件已更新，数据库读回失败怎么办？",
  "diagramId": "G-15",
  "viewType": "恢复决策",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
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
    "14",
    "16",
    "19"
  ]
}
---

# 文件已更新，数据库读回失败怎么办？

**保留当前文件，按原编号回读，再决定是否需要同步。** 文件写入、更新请求的返回值与下一次检索读到的内容，是三个不同的观察点。

假设审核者刚把「所有请求设置超时」改成「普通请求设置超时」。搜索结果仍是旧措辞。先查详情，避免把索引延迟当成正文写入失败。

<!-- diagram -->

## 图中术语

**读库**是供查询使用的 SQLite 数据。**回执**是服务为本次请求返回的对象。**分歧**指不同存储结果无法确认一致。图中「核对文件与读库」需要另行操作，更新路由不会自动替你运行同步。

## 正常路径与成功判据

`PATCH /api/v1/knowledge/:id` 校验变更内容，把编号、变更字段和调用上下文交给知识服务。返回对象通过回执检查后，路由将它转换为响应。一个具体测试里，标题已更新，条目仍是 [pending](#E-15-02)。若目标是发布，还要走[发布流程](../14/README.md)。

再[按编号查详情](#E-15-06)，请求 `GET /api/v1/knowledge/:id`，逐项比对编号、正文和生命周期。详情尝试附带来源路径、状态与新路径。无来源记录或读取来源失败时，标注可能缺席。**没有漂移标注，不能证明引用仍然有效。**

## 异常与恢复

- **[写回执为 null](#E-15-03)。** 路由报告 502、写入状态 unknown、需要回读、禁止自动重试。测试替身已记录一次写入，不能从响应倒推出写入没有发生。
- **[服务直接抛错](#E-15-04)。** 非回执异常由路由交给后续错误中间件。测试注入了「文件已写、数据库回读失败」，证明原异常能离开路由。通用错误处理只在开发环境附带 details，线上响应未必能看到整份错误对象。
- **[确有分歧](#E-15-05)。** 先核对数据根、条目文件与实际连接的数据库。同步报告会列出新增、修改、未变和删除数，另有可选的来源协调与改名修复结果。检查目标编号及报告中的异常，再决定下一步。

## 设计取舍与职责边界

主仓库负责给 Core 知识服务提供文件写入器、仓库和事件总线。CLI 的 `sync` 以 recipes 和 candidates 下的 Markdown 为准，处理文件化知识。不要拿它恢复整个项目数据库。`--dry-run` 是传给同步器的选项，进入命令仍会初始化运行时、打开数据库。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-15。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-15-01"></a>E-15-01 | 更新请求 → 知识服务 · 传入变更 | [lib/shared/schemas/http-requests.ts L42](../../../lib/shared/schemas/http-requests.ts#L42) · [lib/http/routes/knowledge.ts L294](../../../lib/http/routes/knowledge.ts#L294) · [lib/injection/modules/KnowledgeModule.ts L35](../../../lib/injection/modules/KnowledgeModule.ts#L35) · [lib/http/routes/knowledge.ts L300](../../../lib/http/routes/knowledge.ts#L300) | 间接覆盖 [test/unit/KnowledgeModuleFileFirst.test.ts L65](../../../test/unit/KnowledgeModuleFileFirst.test.ts#L65) 注册服务返回更新后的 Markdown。测试从服务入口开始，未检查路由透传全部参数。 |
| <a id="E-15-02"></a>E-15-02 | 知识服务 → 条目回执 · 返回对象 | [lib/shared/knowledge-write-receipt.ts L32](../../../lib/shared/knowledge-write-receipt.ts#L32) · [lib/http/routes/knowledge.ts L300](../../../lib/http/routes/knowledge.ts#L300) | 直接覆盖 [test/unit/KnowledgeWriteReceiptBoundary.test.ts L187](../../../test/unit/KnowledgeWriteReceiptBoundary.test.ts#L187) 路由替身返回含新标题和 pending 的条目，断言响应完整保留这些字段。 |
| <a id="E-15-03"></a>E-15-03 | 知识服务 → 结果未知 · 返回 null | [lib/shared/knowledge-write-receipt.ts L32](../../../lib/shared/knowledge-write-receipt.ts#L32) · [lib/shared/knowledge-write-receipt.ts L3](../../../lib/shared/knowledge-write-receipt.ts#L3) · [lib/http/routes/knowledge.ts L692](../../../lib/http/routes/knowledge.ts#L692) | 直接覆盖 [test/unit/KnowledgeWriteReceiptBoundary.test.ts L75](../../../test/unit/KnowledgeWriteReceiptBoundary.test.ts#L75) 更新在参数化用例中，断言 unknown、requiresReadback 和 retryable 为假。 |
| <a id="E-15-04"></a>E-15-04 | 知识服务 → 服务异常 · 直接抛错 | [lib/http/routes/knowledge.ts L300](../../../lib/http/routes/knowledge.ts#L300) · [lib/http/routes/knowledge.ts L690](../../../lib/http/routes/knowledge.ts#L690) · [lib/http/middleware/errorHandler.ts L16](../../../lib/http/middleware/errorHandler.ts#L16) | 直接覆盖 [test/unit/KnowledgeWriteReceiptBoundary.test.ts L144](../../../test/unit/KnowledgeWriteReceiptBoundary.test.ts#L144) 注入分歧错误后，路由测试检查传出的是同一异常对象，不涉及完整服务器序列化。 |
| <a id="E-15-05"></a>E-15-05 | 核对文件与读库 → 同步报告 · 另行同步 | [bin/cli.ts L2018](../../../bin/cli.ts#L2018) · [bin/cli.ts L2051](../../../bin/cli.ts#L2051) · [lib/Bootstrap.ts L203](../../../lib/Bootstrap.ts#L203) | 间接覆盖 [test/unit/KnowledgeModuleFileFirst.test.ts L68](../../../test/unit/KnowledgeModuleFileFirst.test.ts#L68) 夹具在 update 后调用 syncAll 并回读正文。没有模拟数据库实际故障，也没有通过 CLI 修复。 |
| <a id="E-15-06"></a>E-15-06 | 结果未知 → 核对文件与读库 · 按编号回读 | [lib/http/routes/knowledge.ts L260](../../../lib/http/routes/knowledge.ts#L260) · [lib/http/routes/knowledge.ts L67](../../../lib/http/routes/knowledge.ts#L67) | 间接覆盖 [test/unit/KnowledgeWriteReceiptBoundary.test.ts L90](../../../test/unit/KnowledgeWriteReceiptBoundary.test.ts#L90) 替身已执行一次写入后返回 null。断言只覆盖调用计数，后续人工比对是排查建议。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 空回执 · 收到 KNOWLEDGE_WRITE_RECEIPT_UNAVAILABLE | [E-15-01](#E-15-01) → [E-15-03](#E-15-03) | 直接覆盖 · [test/unit/KnowledgeWriteReceiptBoundary.test.ts L75](../../../test/unit/KnowledgeWriteReceiptBoundary.test.ts#L75)。更新在参数化用例中，断言 unknown、requiresReadback 和 retryable 为假。 |
| 文件写后读库异常 · 服务抛出分歧异常 | [E-15-01](#E-15-01) → [E-15-04](#E-15-04) | 直接覆盖 · [test/unit/KnowledgeWriteReceiptBoundary.test.ts L144](../../../test/unit/KnowledgeWriteReceiptBoundary.test.ts#L144)。注入分歧错误后，路由测试检查传出的是同一异常对象，不涉及完整服务器序列化。 |
| 有条目回执 · 新标题可见但状态仍是 pending | [E-15-01](#E-15-01) → [E-15-02](#E-15-02) | 直接覆盖 · [test/unit/KnowledgeWriteReceiptBoundary.test.ts L187](../../../test/unit/KnowledgeWriteReceiptBoundary.test.ts#L187)。路由替身返回含新标题和 pending 的条目，断言响应完整保留这些字段。 |

继续阅读　[Markdown 与 SQLite的文件依赖](../15/file-dependencies.md) · [候选、审核与发布](../14/README.md) · [检索与向量索引](../16/README.md) · [取消、中断与恢复](../19/README.md)
