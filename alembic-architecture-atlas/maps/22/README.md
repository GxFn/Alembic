---
{
  "id": "22",
  "title": "严格生产与公开切换",
  "question": "私有条目已经激活，外部为什么还读不到？",
  "diagramId": "G-22",
  "viewType": "生命周期",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts",
    "lib/recipe-pipeline/generate/strict/StrictPrivateCorpusRuntime.ts",
    "lib/recipe-pipeline/generate/strict/StrictProductionJournal.ts",
    "lib/shared/knowledge-write-receipt.ts",
    "lib/recipe-pipeline/generate/strict/PublicRouteCas.ts",
    "lib/recipe-pipeline/generate/ColdStartWorkflow.ts",
    "lib/recipe-pipeline/generate/strict/StrictAuthorization.ts",
    "lib/recipe-pipeline/generate/strict/StrictProductionContracts.ts"
  ],
  "schemaPaths": [
    "lib/recipe-pipeline/generate/strict/StrictProductionContracts.ts",
    "lib/recipe-pipeline/generate/strict/StrictProductionJournal.ts"
  ],
  "testPaths": [
    "test/integration/StrictRecipePipelineFacade.integration.test.ts",
    "test/unit/StrictResetAndPublicCas.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "生命周期所引路径或导入变化"
  ],
  "sourceFingerprint": "09494a37690de2678c9eab52f820960e766beb0a33151c56b5d3211d6a28c4eb",
  "related": [
    "10",
    "14",
    "19",
    "20"
  ]
}
---

# 私有条目已经激活，外部为什么还读不到？

**严格生产先在私有范围准备内容，再切换公开路由。** 条目的 active 状态、对外指针已经改变、最终报告已经写好，分别对应三个可以独立核实的结果。

一批网络知识已通过审核，写入时进程却被打断。先查看日志走到哪里，再读取目标指针。即使两个操作都显示「提交中断」，恢复动作也可能不同。

<!-- diagram -->

## 图中术语

**公开路由**指向允许读取的数据版本。**CAS** 要先对照预期旧值，再决定是否替换。**重放**是在已有持续记录的基础上重新核实同一次操作。

## 正常路径与成功判据

严格请求跳过后台普通规划，改由专用编排器校验授权、制品与项目身份。取得发布锁、打开日志和检查点以后，首次生产按顺序准备空白状态、收集事实、制定计划、分析并构建私有内容。

**准备公开。** 对尚未激活的私有条目执行发布，并核对回执及其生命周期。封存语料、绑定覆盖、校验服务快照与清单后，日志才可以进入 PUBLIC_CAS_PREPARED。

**切换版本。** 写入器在锁内读取现有路由。若旧值符合预期，它先写临时文件、同步、替换，再逐项核对摘要和字节。随后记录 PUBLIC_CAS_COMMITTED，写运行报告，再记 FINALIZED。

| 日志位置 | 允许观察到的公开路由 |
|---|---|
| 公开准备之前 | 授权时预期的旧值 |
| 已准备，未记录提交 | 预期旧值或本次准备值 |
| 已记录提交 | 必须能读回本次准备值 |

完整约束见[恢复阶段判定](#E-22-08)。

## 异常与恢复

[写回执丢失](#E-22-03)时不能凭私有条目发生过写入就宣布可读。若此前已切换路由但进程来不及记账，重新进入时得到与准备内容完全相同的字节和摘要，则返回 recovered。若两者不匹配而旧摘要也不符合预期，报冲突，不能覆盖另一份版本。

[恢复检查](#E-22-08)随阶段收紧。准备前必须见到预期旧路由。准备后、提交前允许见到旧路由或本次准备值。提交后必须能读回本次准备值。FINALIZED 再次进入仍需核实服务制品、配置、运行报告及路由。

## 设计取舍与职责边界

只讨论带严格生产请求的整库流程。普通条目发布不必经过这组公开切换步骤。若涉及外部准备，公开提交之前的异常还有受会话与授权动作约束的恢复分支。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-22。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-22-01"></a>E-22-01 | 严格请求 → 授权与绑定 · 核对项目身份 | [lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts L186](../../../lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts#L186) · [lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts L218](../../../lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts#L218) · [lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts L154](../../../lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts#L154) | 直接覆盖 [test/integration/StrictRecipePipelineFacade.integration.test.ts L1544](../../../test/integration/StrictRecipePipelineFacade.integration.test.ts#L1544) 错误项目身份的真实门面夹具断言返回身份不符错误。 |
| <a id="E-22-02"></a>E-22-02 | 授权与绑定 → 私有内容 · 分析与提交 | [lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts L277](../../../lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts#L277) · [lib/recipe-pipeline/generate/strict/StrictPrivateCorpusRuntime.ts L778](../../../lib/recipe-pipeline/generate/strict/StrictPrivateCorpusRuntime.ts#L778) | 间接覆盖 [test/integration/StrictRecipePipelineFacade.integration.test.ts L87](../../../test/integration/StrictRecipePipelineFacade.integration.test.ts#L87) 确认发布回执缺失时流程拒绝继续，不用这条反例断言所有私有内容已完成。 |
| <a id="E-22-03"></a>E-22-03 | 私有内容 → 公开准备 · 验证内容和覆盖 | [lib/recipe-pipeline/generate/strict/StrictProductionJournal.ts L24](../../../lib/recipe-pipeline/generate/strict/StrictProductionJournal.ts#L24) · [lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts L892](../../../lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts#L892) · [lib/recipe-pipeline/generate/strict/StrictPrivateCorpusRuntime.ts L794](../../../lib/recipe-pipeline/generate/strict/StrictPrivateCorpusRuntime.ts#L794) · [lib/shared/knowledge-write-receipt.ts L32](../../../lib/shared/knowledge-write-receipt.ts#L32) | 直接覆盖 [test/integration/StrictRecipePipelineFacade.integration.test.ts L112](../../../test/integration/StrictRecipePipelineFacade.integration.test.ts#L112) 真实写入丢失回执的夹具明确确认未进入公开准备状态。 |
| <a id="E-22-04"></a>E-22-04 | 公开准备 → 路由已提交 · 比较并替换 | [lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts L908](../../../lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts#L908) · [lib/recipe-pipeline/generate/strict/PublicRouteCas.ts L37](../../../lib/recipe-pipeline/generate/strict/PublicRouteCas.ts#L37) · [lib/recipe-pipeline/generate/strict/PublicRouteCas.ts L60](../../../lib/recipe-pipeline/generate/strict/PublicRouteCas.ts#L60) | 直接覆盖 [test/unit/StrictResetAndPublicCas.test.ts L250](../../../test/unit/StrictResetAndPublicCas.test.ts#L250) 在临时目录实际提交后重新读取文件，直接核对目标摘要。 |
| <a id="E-22-06"></a>E-22-06 | 公开准备 → 路由已提交 · 识别已写入值 | [lib/recipe-pipeline/generate/strict/PublicRouteCas.ts L55](../../../lib/recipe-pipeline/generate/strict/PublicRouteCas.ts#L55) · [lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts L913](../../../lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts#L913) | 直接覆盖 [test/unit/StrictResetAndPublicCas.test.ts L251](../../../test/unit/StrictResetAndPublicCas.test.ts#L251) 再次提交同一份准备内容，返回 recovered 与原摘要。 |
| <a id="E-22-07"></a>E-22-07 | 公开准备 → 拒绝覆盖 · 预期旧值不符 | [lib/recipe-pipeline/generate/strict/PublicRouteCas.ts L55](../../../lib/recipe-pipeline/generate/strict/PublicRouteCas.ts#L55) | 直接覆盖 [test/unit/StrictResetAndPublicCas.test.ts L259](../../../test/unit/StrictResetAndPublicCas.test.ts#L259) 新目标使用过期预期值，调用以 CAS_CONFLICT 失败。 |
| <a id="E-22-05"></a>E-22-05 | 路由已提交 → 最终报告 · 写入并封账 | [lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts L921](../../../lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts#L921) | 直接覆盖 [test/integration/StrictRecipePipelineFacade.integration.test.ts L211](../../../test/integration/StrictRecipePipelineFacade.integration.test.ts#L211) 集成测试逐项断言日志尾部包含准备、已提交和最终状态。 |
| <a id="E-22-08"></a>E-22-08 | 最终报告 → 重放核验 · 再次打开检查 | [lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts L250](../../../lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts#L250) · [lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts L384](../../../lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts#L384) · [lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts L1314](../../../lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts#L1314) | 间接覆盖 [test/integration/StrictRecipePipelineFacade.integration.test.ts L937](../../../test/integration/StrictRecipePipelineFacade.integration.test.ts#L937) 同一操作重放返回 FINALIZED，该断言未覆盖每一种路由冲突。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 私有激活 · 私有范围内条目 active，公开切换尚未准备 | [E-22-01](#E-22-01) → [E-22-02](#E-22-02) | 仅源码 · 未找到该条件的专门断言。此处核对私有条目的 active 检查。公开提交尚未发生，不能用整库终态断言替代。 |
| 回执丢失 · 私有写入已完成，缺少发布确认 | [E-22-01](#E-22-01) → [E-22-02](#E-22-02) → [E-22-03](#E-22-03) · 未进入公开准备 | 直接覆盖 · [test/integration/StrictRecipePipelineFacade.integration.test.ts L112](../../../test/integration/StrictRecipePipelineFacade.integration.test.ts#L112)。夹具使私有发布已写入却不返回回执，直接断言日志未进入 PUBLIC_CAS_PREPARED。 |
| 指针已经一致 · 路由字节、摘要与本次准备值都相同 | [E-22-06](#E-22-06) | 直接覆盖 · [test/unit/StrictResetAndPublicCas.test.ts L251](../../../test/unit/StrictResetAndPublicCas.test.ts#L251)。再次提交同一份准备内容，返回 recovered 与原摘要。 |
| 指针不匹配 · 当前值既非准备值，也不符合旧摘要 | [E-22-07](#E-22-07) | 直接覆盖 · [test/unit/StrictResetAndPublicCas.test.ts L259](../../../test/unit/StrictResetAndPublicCas.test.ts#L259)。新目标使用过期预期值，调用以 CAS_CONFLICT 失败。 |
| 已有最终记录 · 同一操作已经 FINALIZED | [E-22-08](#E-22-08) | 间接覆盖 · [test/integration/StrictRecipePipelineFacade.integration.test.ts L937](../../../test/integration/StrictRecipePipelineFacade.integration.test.ts#L937)。同一操作重放返回 FINALIZED，该断言未覆盖每一种路由冲突。 |

继续阅读　[严格生产与公开切换的文件依赖](../22/file-dependencies.md) · [知识生产调度](../10/README.md) · [候选、审核与发布](../14/README.md) · [取消、中断与恢复](../19/README.md) · [构建、安装与五仓合同](../20/README.md)
