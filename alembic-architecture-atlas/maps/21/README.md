---
{
  "id": "21",
  "title": "端到端验收",
  "question": "怎样证明一条团队规范已可实际使用？",
  "diagramId": "G-21",
  "viewType": "验收路径",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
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
    "14",
    "15",
    "16",
    "17",
    "story"
  ]
}
---

# 怎样证明一条团队规范已可实际使用？

**先写出想验证的结果。** 查回正文、找到指定条目、让自动检查命中同一个规则，是三个独立目标。

把「网络请求应设置超时」当作教学案例。假如同事把普通请求和持续连接的适用范围写反了，即使搜索能找到这条知识，内容仍需修正。先核对条目，再谈使用效果。

<!-- diagram -->

## 图中术语

**夹具**是测试专用的输入与环境。**断言**说明测试要求什么结果。本图列出三个验收目标，箭头表示需要收集的证据，不能连读成一次生产调用。

## 正常路径与成功判据

1. **正文一致。** 按知识编号比对正文与适用范围。现有[文件同步测试](#E-21-01)先更新一条知识，再同步，最后从仓库按同一编号读回新正文。
2. **可检索。** 记录项目、查询词、筛选条件、模式和目标编号。仓库的[关键词测试](#E-21-02)用 URLSession 搜索，直接要求首条结果的编号为 se-1。检验语义通道还需另查[实际使用标记](../16/README.md)。
3. **规则确实生效。** 固定测试文本 BAD、语言 TypeScript 和新建的规则编号。由[已命中](#E-21-03)走到[停用后消失](#E-21-04)，最后[重新启用并恢复](#E-21-05)。每次状态变化之后都执行同步，确认结果以同一 ruleId 为准。

## 异常与恢复

如果一次端到端测试只断言 [items 或响应对象已定义](#E-21-06)，空数组也会通过。要证明某条知识可用，必须把创建或发布得到的实际编号拿来比对。

若检查命中数量从两项变成一项，也不能直接判定目标规则已停用。按编号核查消失的是哪一项，再核对是否换了输入、语言或项目。

## 设计取舍与职责边界

以上三组测试使用各自的预置数据。它们支持独立判断，没有证明一条真实超时约定已经走完从模型分析到 Guard 生效的全过程。若将来要做联测，至少要同时保留知识编号、来源、更新后的正文、查询结果编号和对应规则编号，并验证普通请求与持续连接两种输入。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-21。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-21-01"></a>E-21-01 | 验收目标 → 正文一致 · 同步后回读 | [lib/injection/modules/KnowledgeModule.ts L35](../../../lib/injection/modules/KnowledgeModule.ts#L35) · [bin/cli.ts L2044](../../../bin/cli.ts#L2044) | 直接覆盖 [test/unit/KnowledgeModuleFileFirst.test.ts L68](../../../test/unit/KnowledgeModuleFileFirst.test.ts#L68) 临时库用例直接比较同步后的 content.markdown，未制造写库故障。 |
| <a id="E-21-02"></a>E-21-02 | 验收目标 → 检索可见 · 核对目标编号 | [lib/injection/modules/KnowledgeRetrievalModule.ts L23](../../../lib/injection/modules/KnowledgeRetrievalModule.ts#L23) · [bin/cli.ts L1324](../../../bin/cli.ts#L1324) | 直接覆盖 [test/integration/SearchPipeline.test.ts L243](../../../test/integration/SearchPipeline.test.ts#L243) 搜索引擎集成测试检查首条元素的 id。该用例验证独立的预置记录。 |
| <a id="E-21-03"></a>E-21-03 | 验收目标 → 规则命中 · 固定语言与输入 | [lib/injection/modules/GuardModule.ts L25](../../../lib/injection/modules/GuardModule.ts#L25) · [lib/injection/modules/GuardModule.ts L76](../../../lib/injection/modules/GuardModule.ts#L76) | 直接覆盖 [test/unit/GuardModuleFileFirst.test.ts L52](../../../test/unit/GuardModuleFileFirst.test.ts#L52) 注册后的规则服务直接返回包含目标 ruleId 的违规。 |
| <a id="E-21-04"></a>E-21-04 | 规则命中 → 停用复核 · 相同输入 | [lib/http/routes/guardRules.ts L292](../../../lib/http/routes/guardRules.ts#L292) · [lib/injection/modules/GuardModule.ts L33](../../../lib/injection/modules/GuardModule.ts#L33) | 直接覆盖 [test/unit/GuardModuleFileFirst.test.ts L60](../../../test/unit/GuardModuleFileFirst.test.ts#L60) 断言没有该编号，未要求其他规则的结果也为空。 |
| <a id="E-21-05"></a>E-21-05 | 停用复核 → 启用复核 · 重新启用 | [lib/http/routes/guardRules.ts L275](../../../lib/http/routes/guardRules.ts#L275) · [lib/injection/modules/GuardModule.ts L33](../../../lib/injection/modules/GuardModule.ts#L33) | 直接覆盖 [test/unit/GuardModuleFileFirst.test.ts L68](../../../test/unit/GuardModuleFileFirst.test.ts#L68) 明确断言重新启用后出现同一个 ruleId。 |
| <a id="E-21-06"></a>E-21-06 | 检索可见 → 结果结构 · 识别弱断言 | [bin/cli.ts L1335](../../../bin/cli.ts#L1335) | 间接覆盖 [test/e2e/FullPipeline.test.ts L83](../../../test/e2e/FullPipeline.test.ts#L83) FullPipeline 的返回值断言未比较创建条目的编号，也未要求 items 非空。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 结构存在 · 响应中 items 是空数组 | [E-21-06](#E-21-06) | 间接覆盖 · [test/e2e/FullPipeline.test.ts L83](../../../test/e2e/FullPipeline.test.ts#L83)。FullPipeline 的返回值断言未比较创建条目的编号，也未要求 items 非空。 |
| 比对编号 · 关键词用例检查首条编号为 se-1 | [E-21-02](#E-21-02) | 直接覆盖 · [test/integration/SearchPipeline.test.ts L243](../../../test/integration/SearchPipeline.test.ts#L243)。搜索引擎集成测试检查首条元素的 id。该用例验证独立的预置记录。 |
| 停用后再启用 · 相同输入、相同规则编号，命中从有到无再恢复 | [E-21-03](#E-21-03) → [E-21-04](#E-21-04) → [E-21-05](#E-21-05) | 直接覆盖 · [test/unit/GuardModuleFileFirst.test.ts L68](../../../test/unit/GuardModuleFileFirst.test.ts#L68)。明确断言重新启用后出现同一个 ruleId。 |

继续阅读　[端到端验收的文件依赖](../21/file-dependencies.md) · [候选、审核与发布](../14/README.md) · [Markdown 与 SQLite](../15/README.md) · [检索与向量索引](../16/README.md) · [Guard 与规则反馈](../17/README.md) · [业务主线](../story/README.md)
