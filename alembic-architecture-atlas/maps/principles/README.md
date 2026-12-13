---
{
  "id": "principles",
  "title": "设计原则",
  "question": "什么时候可以相信一个“成功”标记？",
  "diagramId": "G-principles",
  "viewType": "验证决策",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/daemon/runtime/ProjectRuntimeControl.ts",
    "lib/http/routes/knowledge.ts",
    "lib/http/routes/search.ts",
    "lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts",
    "lib/daemon/jobs/DaemonJobRunner.ts",
    "lib/daemon/jobs/bootstrapStatusClassification.ts",
    "lib/http/routes/jobs.ts"
  ],
  "schemaPaths": [
    "lib/shared/knowledge-write-receipt.ts"
  ],
  "testPaths": [
    "test/unit/ProjectRuntimeControl.test.ts",
    "test/unit/KnowledgeWriteReceiptBoundary.test.ts",
    "test/unit/SearchRouteTelemetry.test.ts",
    "test/integration/StrictRecipePipelineFacade.integration.test.ts",
    "test/unit/BootstrapStatusClassification.test.ts",
    "test/unit/JobsRoute.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "验证决策所引路径或导入变化"
  ],
  "sourceFingerprint": "76b032c620bf896a50e5ce0ab30b683bce4c71e4255a81e40ebdb7576533b5fb",
  "related": [
    "01",
    "04",
    "15",
    "22"
  ]
}
---

# 什么时候可以相信一个“成功”标记？

假如后台任务显示完成，批量审核也返回了确认标记，同事却没有搜到规范。最有用的下一步是**找到还没得到证明的那一环**。重新发起分析前，先保留本次编号与响应。

<!-- diagram -->

## 图中术语

回执描述一次操作报告的结果。回读是用独立查询再次确认。未知表示现有信息不足以断定是否已经写入。对外可见性则取决于实际使用的版本。

## 三个有反例的推断

| 看到的信号 | 同样可能成立的情况 | 如何决定下一步 |
|---|---|---|
| 后台任务 completed | 已关联会话中有维度失败 | [看会话摘要](#E-PRINCIPLES-05)，找具体失败或跳过原因 |
| 批量请求 confirmed | [两项都缺回执](#E-PRINCIPLES-02)，成功集合为空 | 逐个核对 published 中的对象，先回读未知项 |
| 搜索返回条目 | [模型未参与](#E-PRINCIPLES-03)，实际使用稀疏检索 | 同看 requestedMode、actualMode 和 semanticUsed |

## 先对齐项目，再对齐时间

选中目录是用户的操作目标，运行状态来自项目控制器对进程的判断。先比对实际根、服务地址和数据位置。[选择记录](#E-PRINCIPLES-01)与当前正在处理请求的进程可能不同。

展示快照记录的是一次执行。它可能在[读取详情时才由已有事件重建](#E-PRINCIPLES-06)。不要把文件创建时间当作原任务结束时间。

## 异常与恢复

最先缺少哪一项证据，就从对应入口补查。发布缺回执先读原编号，索引异常先核对刷新，只有涉及严格生产的整库切换时才需要验证[公开路由与最终记录](#E-PRINCIPLES-04)。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-principles。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-PRINCIPLES-01"></a>E-PRINCIPLES-01 | 待核实结果 → 项目归属 · 选中与运行 | [lib/daemon/runtime/ProjectRuntimeControl.ts L226](../../../lib/daemon/runtime/ProjectRuntimeControl.ts#L226) · [lib/daemon/runtime/ProjectRuntimeControl.ts L437](../../../lib/daemon/runtime/ProjectRuntimeControl.ts#L437) | 直接覆盖 [test/unit/ProjectRuntimeControl.test.ts L318](../../../test/unit/ProjectRuntimeControl.test.ts#L318) 夹具只做选择，断言没有活跃项目。不能外推为选择一定会停掉其他进程。 |
| <a id="E-PRINCIPLES-02"></a>E-PRINCIPLES-02 | 待核实结果 → 写入事实 · 缺回执先回读 | [lib/http/routes/knowledge.ts L493](../../../lib/http/routes/knowledge.ts#L493) | 直接覆盖 [test/unit/KnowledgeWriteReceiptBoundary.test.ts L163](../../../test/unit/KnowledgeWriteReceiptBoundary.test.ts#L163) 操作 confirmed 为真，但两项写入未知，没有任何发布成功项。 |
| <a id="E-PRINCIPLES-03"></a>E-PRINCIPLES-03 | 待核实结果 → 读取能力 · 核对实际模式 | [lib/http/routes/search.ts L372](../../../lib/http/routes/search.ts#L372) | 直接覆盖 [test/unit/SearchRouteTelemetry.test.ts L151](../../../test/unit/SearchRouteTelemetry.test.ts#L151) 降级夹具清楚记录实际模式和原因。 |
| <a id="E-PRINCIPLES-04"></a>E-PRINCIPLES-04 | 待核实结果 → 公开可见性 · 检查提交依据 | [lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts L909](../../../lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts#L909) | 直接覆盖 [test/integration/StrictRecipePipelineFacade.integration.test.ts L211](../../../test/integration/StrictRecipePipelineFacade.integration.test.ts#L211) 断言公开切换之前已有服务快照和清单阶段。 |
| <a id="E-PRINCIPLES-05"></a>E-PRINCIPLES-05 | 待核实结果 → 任务结果 · 部分成功 | [lib/daemon/jobs/DaemonJobRunner.ts L1038](../../../lib/daemon/jobs/DaemonJobRunner.ts#L1038) · [lib/daemon/jobs/bootstrapStatusClassification.ts L18](../../../lib/daemon/jobs/bootstrapStatusClassification.ts#L18) | 直接覆盖 [test/unit/BootstrapStatusClassification.test.ts L14](../../../test/unit/BootstrapStatusClassification.test.ts#L14) 用部分成功输入直接验证分类函数返回 completed。 |
| <a id="E-PRINCIPLES-06"></a>E-PRINCIPLES-06 | 待核实结果 → 过程材料 · 区分读取和写回 | [lib/http/routes/jobs.ts L225](../../../lib/http/routes/jobs.ts#L225) · [lib/http/routes/jobs.ts L402](../../../lib/http/routes/jobs.ts#L402) | 直接覆盖 [test/unit/JobsRoute.test.ts L169](../../../test/unit/JobsRoute.test.ts#L169) 快照响应构造器执行后，测试核对返回的文件路径确实存在。 |

继续阅读　[一个产品，五个仓库](../01/README.md) · [容器与服务生命周期](../04/README.md) · [Markdown 与 SQLite](../15/README.md) · [严格生产与公开切换](../22/README.md)
