---
{
  "id": "11-files",
  "title": "全量首扫的文件依赖",
  "question": "清理和生成各由哪个文件触发？",
  "diagramId": "F-11",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/recipe-pipeline/generate/ColdStartWorkflow.ts",
    "lib/service/cleanup/CleanupService.ts",
    "lib/project-facts/CertifiedProjectFactsRuntime.ts",
    "lib/recipe-pipeline/generate/execution/TaskManagerDispatch.ts",
    "lib/recipe-pipeline/generate/execution/consumers/SourceRefSyncConsumer.ts",
    "lib/recipe-pipeline/generate/execution/consumers/RecipeVectorGenerationConsumer.ts",
    "lib/recipe-pipeline/generate/GenerateWorkflow.ts",
    "lib/project-scope/ProjectScopeAnalysis.ts",
    "lib/recipe-pipeline/generate/execution/AiDimensionDispatcher.ts"
  ],
  "schemaPaths": [
    "lib/recipe-pipeline/generate/GenerateWorkflow.ts"
  ],
  "testPaths": [
    "test/unit/CleanupService.test.ts",
    "test/unit/ColdStartPlanSelection.test.ts",
    "test/unit/SourceRefSyncConsumer.test.ts",
    "test/unit/RecipeVectorGenerationConsumer.test.ts",
    "test/unit/GenerateWorkflow.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "运行时序所引路径或导入变化"
  ],
  "sourceFingerprint": "aca521166bacae2bb5bc91adf584259f0e80df45b2e4ab49ec47b3bf59bb59e5",
  "related": [
    "11"
  ]
}
---

# 清理和生成各由哪个文件触发？

先查看 ColdStartWorkflow.ts 的出边。重置策略取得创建清理服务的工厂，其余直接引用分别负责项目事实、会话和完成监听。

为什么收到全量报告，却没有看到补齐的来源？先查是否登记了监听，再看收到的完成事件是否匹配当前生成会话。

<!-- diagram -->

## 图中术语

动态导入表示按需加载；反向导入注册函数让分派器能找到具体实现。它们不能直接说明运行时相互递归。

## 沿导入核对使用位置

先看[清理服务](#I-b29e779c08db)如何交给重置策略。再比较[来源监听](#I-54e5fb8e3db9)与[向量维护](#I-4d9ddce97c37)，确认哪些操作等待会话事件，哪些在跳过填充时也会执行。

选择「全图」后查找 SourceRefSyncConsumer.ts 与 RecipeVectorGenerationConsumer.ts。前者按生成会话匹配来源同步，后者既可订阅完成事件，也支持显式调用。

## 回执和监听都出现了，先看哪处引用？

在 ColdStartWorkflow.ts 中按行号比较。先尝试创建生成会话。允许异步填充时，先登记来源协调和向量维护，再调用派发器。跳过填充时，向量维护还有独立调用点。

监听器等待匹配的会话事件，派发器通过回调启动管线。它们不需要彼此导入。文件图给出安装位置，确认是否真正接到完成通知，还要回读相同会话的标识。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-11。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-88f8cb7a48cc"></a>I-88f8cb7a48cc | 类型 · ../project-scope/ProjectScopeAnalysis.js | [lib/project-facts/CertifiedProjectFactsRuntime.ts L37](../../../lib/project-facts/CertifiedProjectFactsRuntime.ts#L37) | 未覆盖，仅验证导入语法 |
| <a id="I-b29e779c08db"></a>I-b29e779c08db | 静态 · #service/cleanup/CleanupService.js | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L48](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L48) | 未覆盖，仅验证导入语法 |
| <a id="I-c2890b0d4265"></a>I-c2890b0d4265 | 静态 · ../../project-facts/CertifiedProjectFactsRuntime.js | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L50](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L50) | 未覆盖，仅验证导入语法 |
| <a id="I-55e8e3b9101b"></a>I-55e8e3b9101b | 静态 · ../../project-scope/ProjectScopeAnalysis.js | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L69](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L69) | 未覆盖，仅验证导入语法 |
| <a id="I-f8784e7d99d4"></a>I-f8784e7d99d4 | 静态 · ./execution/AiDimensionDispatcher.js | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L75](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L75) | 未覆盖，仅验证导入语法 |
| <a id="I-4d9ddce97c37"></a>I-4d9ddce97c37 | 静态 · ./execution/consumers/RecipeVectorGenerationConsumer.js | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L79](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L79) | 未覆盖，仅验证导入语法 |
| <a id="I-54e5fb8e3db9"></a>I-54e5fb8e3db9 | 静态 · ./execution/consumers/SourceRefSyncConsumer.js | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L83](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L83) | 未覆盖，仅验证导入语法 |
| <a id="I-c80066adcf21"></a>I-c80066adcf21 | 混合 · ./GenerateWorkflow.js | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L84](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L84) | 未覆盖，仅验证导入语法 |
| <a id="I-44bbd67ea99b"></a>I-44bbd67ea99b | 动态 · ./ColdStartWorkflow.js · loadGenerateWorkflowImplementation | [lib/recipe-pipeline/generate/GenerateWorkflow.ts L95](../../../lib/recipe-pipeline/generate/GenerateWorkflow.ts#L95) | 未覆盖，仅验证导入语法 |
| <a id="I-b50b3de617ff"></a>I-b50b3de617ff | 静态 · ./TaskManagerDispatch.js | [lib/recipe-pipeline/generate/execution/AiDimensionDispatcher.ts L4](../../../lib/recipe-pipeline/generate/execution/AiDimensionDispatcher.ts#L4) | 未覆盖，仅验证导入语法 |

继续阅读　[全量首扫](../11/README.md)
