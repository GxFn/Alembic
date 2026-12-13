---
{
  "id": "13-files",
  "title": "模型与 Agent 执行的文件依赖",
  "question": "一次维度分析跨过哪些文件？",
  "diagramId": "F-13",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/recipe-pipeline/generate/execution/AiDimensionDispatcher.ts",
    "lib/recipe-pipeline/generate/execution/TaskManagerDispatch.ts",
    "lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts",
    "lib/recipe-pipeline/generate/execution/AiDimensionPreparation.ts",
    "lib/recipe-pipeline/generate/runtime/GenerateEventEmitter.ts",
    "lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts",
    "lib/recipe-pipeline/generate/execution/DimensionAdmission.ts",
    "lib/recipe-pipeline/generate/execution/SessionExecutionBuilder.ts",
    "lib/injection/modules/AgentModule.ts",
    "lib/recipe-pipeline/generate/execution/AgentRunProjections.ts",
    "lib/recipe-pipeline/generate/execution/consumers/DimensionResultConsumer.ts",
    "lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts",
    "lib/recipe-pipeline/generate/execution/AiDimensionFinalizer.ts",
    "lib/recipe-pipeline/generate/ColdStartWorkflow.ts"
  ],
  "schemaPaths": [
    "lib/recipe-pipeline/generate/execution/AiDimensionTypes.ts"
  ],
  "testPaths": [
    "test/unit/GenerateEventEmitter.test.ts",
    "test/unit/GenerateSessionExecutionBuilder.test.ts",
    "test/unit/GenerateProjection.test.ts",
    "test/unit/GenerateDimensionConsumer.test.ts",
    "test/unit/GenerateSessionConsumer.test.ts",
    "test/unit/AiDimensionFinalizer.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "运行时序所引路径或导入变化"
  ],
  "sourceFingerprint": "f212d6a889153c25f97159cfd891966c71478f131bb07125ff228de76fd93af9",
  "related": [
    "13"
  ]
}
---

# 一次维度分析跨过哪些文件？

沿 AiDimensionDispatcher.ts 找到调度点，再看 AiDimensionPipeline.ts 如何连接准备、会话和收尾。

若日志里有模型回复而没有候选，首先定位执行服务和回调的交接点，再确认投影如何计数。

<!-- diagram -->

## 图中术语

调度器将执行函数作为参数传出。回调由宿主构造，交给 Agent 后在执行期间触发。它们和 import 的方向可能不同。

## 沿导入核对使用位置

调度器把[维度管线函数](#I-6308d8cee191)交给异步派发。实际管线还要检查[执行准备结果](#I-80636f6c9614)，随后才有机会到达[收尾函数](#I-236d643b9b74)。

查找 SessionExecutionBuilder.ts，观察它怎样处理子结果。选择 AgentRunProjections.ts 的上游，比较准备会话和接收回调的位置。最后检查 AiDimensionFinalizer.ts 的收尾入口。

## 回复、提交和收尾分别由谁消费？

AiDimensionDispatcher 把执行函数作为参数交给调度器。AiDimensionPipeline 先取准备结果，再进入会话。SessionExecutionBuilder 交出的子任务回调可能在父调用返回前消费结果。

AgentRunProjections 负责整理结果。真正提交知识还要看工具上下文提供的网关。要确认计数与来源，用[业务图](../13/README.md)核对有效提交，别把一次调用等同于一次写入。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-13。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-f8784e7d99d4"></a>I-f8784e7d99d4 | 静态 · ./execution/AiDimensionDispatcher.js | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L75](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L75) | 未覆盖，仅验证导入语法 |
| <a id="I-6308d8cee191"></a>I-6308d8cee191 | 静态 · ./AiDimensionPipeline.js | [lib/recipe-pipeline/generate/execution/AiDimensionDispatcher.ts L3](../../../lib/recipe-pipeline/generate/execution/AiDimensionDispatcher.ts#L3) | 未覆盖，仅验证导入语法 |
| <a id="I-b50b3de617ff"></a>I-b50b3de617ff | 静态 · ./TaskManagerDispatch.js | [lib/recipe-pipeline/generate/execution/AiDimensionDispatcher.ts L4](../../../lib/recipe-pipeline/generate/execution/AiDimensionDispatcher.ts#L4) | 未覆盖，仅验证导入语法 |
| <a id="I-2437128ef678"></a>I-2437128ef678 | 类型 · ./AiDimensionPreparation.js | [lib/recipe-pipeline/generate/execution/AiDimensionFinalizer.ts L10](../../../lib/recipe-pipeline/generate/execution/AiDimensionFinalizer.ts#L10) | 未覆盖，仅验证导入语法 |
| <a id="I-93ce76d8d0d6"></a>I-93ce76d8d0d6 | 类型 · ./AiDimensionSessionRunner.js | [lib/recipe-pipeline/generate/execution/AiDimensionFinalizer.ts L11](../../../lib/recipe-pipeline/generate/execution/AiDimensionFinalizer.ts#L11) | 未覆盖，仅验证导入语法 |
| <a id="I-236d643b9b74"></a>I-236d643b9b74 | 静态 · ./AiDimensionFinalizer.js | [lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts L4](../../../lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts#L4) | 未覆盖，仅验证导入语法 |
| <a id="I-80636f6c9614"></a>I-80636f6c9614 | 静态 · ./AiDimensionPreparation.js | [lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts L5](../../../lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts#L5) | 未覆盖，仅验证导入语法 |
| <a id="I-abf0f22b1f25"></a>I-abf0f22b1f25 | 混合 · ./AiDimensionSessionRunner.js | [lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts L9](../../../lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts#L9) | 未覆盖，仅验证导入语法 |
| <a id="I-8dc6677d8522"></a>I-8dc6677d8522 | 静态 · ./AgentRunProjections.js | [lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts L14](../../../lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts#L14) | 未覆盖，仅验证导入语法 |
| <a id="I-a3085368bfd6"></a>I-a3085368bfd6 | 类型 · ./AiDimensionPreparation.js | [lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts L18](../../../lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts#L18) | 未覆盖，仅验证导入语法 |
| <a id="I-99560b505ab7"></a>I-99560b505ab7 | 混合 · ./DimensionAdmission.js | [lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts L19](../../../lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts#L19) | 未覆盖，仅验证导入语法 |
| <a id="I-ec8a97dcb085"></a>I-ec8a97dcb085 | 静态 · ./SessionExecutionBuilder.js | [lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts L39](../../../lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts#L39) | 未覆盖，仅验证导入语法 |
| <a id="I-d029fd61ebd4"></a>I-d029fd61ebd4 | 静态 · ./AgentRunProjections.js | [lib/recipe-pipeline/generate/execution/SessionExecutionBuilder.ts L14](../../../lib/recipe-pipeline/generate/execution/SessionExecutionBuilder.ts#L14) | 未覆盖，仅验证导入语法 |

继续阅读　[模型与 Agent 执行](../13/README.md)
