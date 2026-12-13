---
{
  "id": "09-files",
  "title": "项目事实与代码图的文件依赖",
  "question": "怎样找出读取同一份事实的四个文件？",
  "diagramId": "F-09",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/project-facts/CertifiedProjectFactsRuntime.ts",
    "lib/recipe-pipeline/plan/PlanSelectionGate.ts",
    "lib/recipe-pipeline/generate/ColdStartWorkflow.ts",
    "lib/project-scope/ProjectScopeAnalysis.ts",
    "lib/recipe-pipeline/generate/execution/AiDimensionPreparation.ts",
    "lib/service/module/ModuleService.ts"
  ],
  "schemaPaths": [
    "lib/project-facts/ProjectContextWorkflowFacts.ts",
    "lib/project-scope/ProjectScopeAnalysis.ts"
  ],
  "testPaths": [
    "test/unit/ProjectContextCertifiedAdapters.test.ts",
    "test/unit/DaemonJobRunnerPlanGate.test.ts",
    "test/unit/ProjectScopeAnalysis.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "数据流所引路径或导入变化"
  ],
  "sourceFingerprint": "5bdb2462ce851e24ced293af4112cb0094cf4ca58ff110aca6fc95f06395c087",
  "related": [
    "09"
  ]
}
---

# 怎样找出读取同一份事实的四个文件？

从 CertifiedProjectFactsRuntime.ts 的上游开始，找规划、首扫、维度准备与模块服务。四个入口对同一份材料有不同用途。

若依赖关系在规划阶段可见，到生成时却缺失，先比较两个入口传入的消费者身份，再沿准备阶段查看会话绑定。

<!-- diagram -->

## 图中术语

实线表示包含运行时导入，虚线表示纯类型关系。工作区包停在公开子路径。相同方向上的多处引用可单独查看。

## 沿导入核对使用位置

把[计划读取](#I-1b0ec69cf0f7)和[生成读取](#I-c2890b0d4265)并排核对，再查[依赖关系读取](#I-a8e52769ba25)。三个位置都指向同一宿主适配器，传入的消费身份不同。

先选「全图」，搜索 reopenMainCertifiedProjectFactsConsumer。按引用位置比较 PlanSelectionGate.ts、ColdStartWorkflow.ts、AiDimensionPreparation.ts 和 ModuleService.ts。再选择宿主适配器，核对它从 Core 使用的存储和采集接口。

## 一个事实产物为什么有四个读取入口？

PlanSelectionGate 与 ColdStartWorkflow 面向不同的读取用途。AiDimensionPreparation 取得依赖关系，ModuleService 采用模块覆盖视图。确认用途要看消费者名称和实际调用参数。

宿主适配器再进入 Core 的项目事实公共子路径。实时索引还有单独的会话与刷新条件。类型导入没有执行读取，依赖图本身也不能证明产物刚刚重新生成。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-09。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-facd1b5f21cf"></a>I-facd1b5f21cf | 混合 · @alembic/core/project-context-foundation | [lib/project-facts/CertifiedProjectFactsRuntime.ts L14](../../../lib/project-facts/CertifiedProjectFactsRuntime.ts#L14) | 未覆盖，仅验证导入语法 |
| <a id="I-88f8cb7a48cc"></a>I-88f8cb7a48cc | 类型 · ../project-scope/ProjectScopeAnalysis.js | [lib/project-facts/CertifiedProjectFactsRuntime.ts L37](../../../lib/project-facts/CertifiedProjectFactsRuntime.ts#L37) | 未覆盖，仅验证导入语法 |
| <a id="I-c2890b0d4265"></a>I-c2890b0d4265 | 静态 · ../../project-facts/CertifiedProjectFactsRuntime.js | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L50](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L50) | 未覆盖，仅验证导入语法 |
| <a id="I-55e8e3b9101b"></a>I-55e8e3b9101b | 静态 · ../../project-scope/ProjectScopeAnalysis.js | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L69](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L69) | 未覆盖，仅验证导入语法 |
| <a id="I-a8e52769ba25"></a>I-a8e52769ba25 | 静态 · ../../../project-facts/CertifiedProjectFactsRuntime.js | [lib/recipe-pipeline/generate/execution/AiDimensionPreparation.ts L9](../../../lib/recipe-pipeline/generate/execution/AiDimensionPreparation.ts#L9) | 未覆盖，仅验证导入语法 |
| <a id="I-c4e2fedc7b52"></a>I-c4e2fedc7b52 | 混合 · ../../../project-scope/ProjectScopeAnalysis.js | [lib/recipe-pipeline/generate/execution/AiDimensionPreparation.ts L22](../../../lib/recipe-pipeline/generate/execution/AiDimensionPreparation.ts#L22) | 未覆盖，仅验证导入语法 |
| <a id="I-1b0ec69cf0f7"></a>I-1b0ec69cf0f7 | 静态 · ../../project-facts/CertifiedProjectFactsRuntime.js | [lib/recipe-pipeline/plan/PlanSelectionGate.ts L26](../../../lib/recipe-pipeline/plan/PlanSelectionGate.ts#L26) | 未覆盖，仅验证导入语法 |
| <a id="I-61032f4ba859"></a>I-61032f4ba859 | 静态 · ../../project-scope/ProjectScopeAnalysis.js | [lib/recipe-pipeline/plan/PlanSelectionGate.ts L33](../../../lib/recipe-pipeline/plan/PlanSelectionGate.ts#L33) | 未覆盖，仅验证导入语法 |
| <a id="I-ce376bfaa1aa"></a>I-ce376bfaa1aa | 混合 · ../../project-facts/CertifiedProjectFactsRuntime.js | [lib/service/module/ModuleService.ts L26](../../../lib/service/module/ModuleService.ts#L26) | 未覆盖，仅验证导入语法 |

继续阅读　[项目事实与代码图](../09/README.md)
