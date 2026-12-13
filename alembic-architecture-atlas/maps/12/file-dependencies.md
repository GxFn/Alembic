---
{
  "id": "12-files",
  "title": "增量重扫与演化的文件依赖",
  "question": "重扫怎样把文件差异交给知识计划？",
  "diagramId": "F-12",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts",
    "lib/service/cleanup/CleanupService.ts",
    "lib/project-facts/ProjectContextWorkflowFacts.ts",
    "lib/recipe-pipeline/generate/GenerateWorkflow.ts",
    "lib/recipe-pipeline/generate/incremental/RescanMiningPlanArgs.ts",
    "lib/recipe-pipeline/generate/incremental/RescanCoverageLedgerWriter.ts",
    "lib/recipe-pipeline/sustain/ProduceSessionPlan.ts"
  ],
  "schemaPaths": [
    "lib/recipe-pipeline/generate/incremental/RescanMiningPlanArgs.ts"
  ],
  "testPaths": [
    "test/unit/KnowledgeRescanIntent.test.ts",
    "test/unit/CleanupService.test.ts",
    "test/unit/KnowledgeRescanPlan.test.ts",
    "test/unit/GenerateWorkflow.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "数据流所引路径或导入变化"
  ],
  "sourceFingerprint": "3174b4947c772e4ebef8a8de66dd85ed8b1fb95a1146c16e5838610afe82062e",
  "related": [
    "12"
  ]
}
---

# 重扫怎样把文件差异交给知识计划？

从 IncrementalRescanWorkflow.ts 的导入出发，追清理服务、事实采集和计划约束。文件名里都有「重扫」，职责却不同。

如果一项改名引发多维度检查，先看当前文件清单怎样生成，再看计划怎样解释变更。若只关心补了多少新知识，还需要核对覆盖写入。

<!-- diagram -->

## 图中术语

文件关系展示静态依赖。仅类型引用允许使用对方定义的输入结构，不能证明调用方运行过相关函数。

## 沿导入核对使用位置

[清理服务](#I-b58bcfa12300)决定保留哪些材料。[文件事实](#I-c7c1a2e4cc25)参与差异计算。[生产会话计划](#I-11c3065082d0)决定如何组织后续工作。排查缺口时逐项核对。

用 buildProjectContextWorkflowFacts 搜索采集入口。RescanMiningPlanArgs.ts 汇总各维度目标和模块绑定，RescanCoverageLedgerWriter.ts 接收维度结果。它们处于规划和执行的两端。

## 为什么同一份重扫报告要追三种文件？

当前清单与历史路径的比较在 ProjectContextWorkflowFacts。IncrementalRescanWorkflow 汇总审计和计划，又从维度结果回调向覆盖写入器提供被接受的来源。

旧的 sustain/KnowledgeRescanWorkflow.ts 只保留兼容导出。动态加载发生在 GenerateWorkflow.ts。遇到展示状态与调度不一致时，沿执行实现和响应组装分别检查，不能从 re-export 次数推断执行次数。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-12。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-b14185685b29"></a>I-b14185685b29 | 类型 · ../../project-facts/ProjectContextWorkflowFacts.js | [lib/recipe-pipeline/generate/GenerateWorkflow.ts L8](../../../lib/recipe-pipeline/generate/GenerateWorkflow.ts#L8) | 未覆盖，仅验证导入语法 |
| <a id="I-32f2a38a2841"></a>I-32f2a38a2841 | 动态 · ./incremental/IncrementalRescanWorkflow.js · loadGenerateWorkflowImplementation | [lib/recipe-pipeline/generate/GenerateWorkflow.ts L99](../../../lib/recipe-pipeline/generate/GenerateWorkflow.ts#L99) | 未覆盖，仅验证导入语法 |
| <a id="I-b58bcfa12300"></a>I-b58bcfa12300 | 静态 · #service/cleanup/CleanupService.js | [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L48](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L48) | 未覆盖，仅验证导入语法 |
| <a id="I-c7c1a2e4cc25"></a>I-c7c1a2e4cc25 | 混合 · ../../../project-facts/ProjectContextWorkflowFacts.js | [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L50](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L50) | 未覆盖，仅验证导入语法 |
| <a id="I-11c3065082d0"></a>I-11c3065082d0 | 静态 · ../../sustain/ProduceSessionPlan.js | [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L77](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L77) | 未覆盖，仅验证导入语法 |
| <a id="I-4f8c7ea1199d"></a>I-4f8c7ea1199d | 混合 · ../GenerateWorkflow.js | [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L91](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L91) | 未覆盖，仅验证导入语法 |
| <a id="I-43634de46d01"></a>I-43634de46d01 | 静态 · ./RescanCoverageLedgerWriter.js | [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L97](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L97) | 未覆盖，仅验证导入语法 |
| <a id="I-085b6fc8a7af"></a>I-085b6fc8a7af | 静态 · ./RescanMiningPlanArgs.js | [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L98](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L98) | 未覆盖，仅验证导入语法 |
| <a id="I-c9e868fff08a"></a>I-c9e868fff08a | 类型 · ../../../project-facts/ProjectContextWorkflowFacts.js | [lib/recipe-pipeline/generate/incremental/RescanCoverageLedgerWriter.ts L19](../../../lib/recipe-pipeline/generate/incremental/RescanCoverageLedgerWriter.ts#L19) | 未覆盖，仅验证导入语法 |
| <a id="I-943b673d699f"></a>I-943b673d699f | 类型 · ../GenerateWorkflow.js | [lib/recipe-pipeline/generate/incremental/RescanCoverageLedgerWriter.ts L20](../../../lib/recipe-pipeline/generate/incremental/RescanCoverageLedgerWriter.ts#L20) | 未覆盖，仅验证导入语法 |
| <a id="I-597639c31db0"></a>I-597639c31db0 | 静态 · ./RescanMiningPlanArgs.js | [lib/recipe-pipeline/generate/incremental/RescanCoverageLedgerWriter.ts L21](../../../lib/recipe-pipeline/generate/incremental/RescanCoverageLedgerWriter.ts#L21) | 未覆盖，仅验证导入语法 |
| <a id="I-5d4a1be4a051"></a>I-5d4a1be4a051 | 类型 · ../../../project-facts/ProjectContextWorkflowFacts.js | [lib/recipe-pipeline/generate/incremental/RescanMiningPlanArgs.ts L15](../../../lib/recipe-pipeline/generate/incremental/RescanMiningPlanArgs.ts#L15) | 未覆盖，仅验证导入语法 |
| <a id="I-f7372a6e13e3"></a>I-f7372a6e13e3 | 类型 · ../GenerateWorkflow.js | [lib/recipe-pipeline/generate/incremental/RescanMiningPlanArgs.ts L16](../../../lib/recipe-pipeline/generate/incremental/RescanMiningPlanArgs.ts#L16) | 未覆盖，仅验证导入语法 |

继续阅读　[增量重扫与演化](../12/README.md)
