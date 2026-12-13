---
{
  "id": "02-files",
  "title": "CLI 与知识生产的文件依赖",
  "question": "CLI 与知识生产的文件依赖",
  "diagramId": "F-02",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "bin/cli.ts",
    "lib/Bootstrap.ts",
    "lib/injection/ServiceContainer.ts",
    "lib/recipe-pipeline/generate/GenerateWorkflow.ts",
    "lib/recipe-pipeline/generate/ColdStartWorkflow.ts",
    "lib/recipe-pipeline/generate/execution/AiDimensionDispatcher.ts",
    "lib/recipe-pipeline/generate/execution/TaskManagerDispatch.ts",
    "lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts",
    "lib/recipe-pipeline/generate/execution/AiDimensionPreparation.ts",
    "lib/recipe-pipeline/generate/runtime/GenerateEventEmitter.ts",
    "lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts",
    "lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts"
  ],
  "schemaPaths": [
    "lib/recipe-pipeline/generate/GenerateWorkflow.ts",
    "lib/injection/ServiceMap.ts"
  ],
  "testPaths": [
    "test/integration/GenerateLifecycle.test.ts",
    "test/integration/ServiceContainer.test.ts",
    "test/unit/GenerateWorkflow.test.ts",
    "test/unit/GenerateEventEmitter.test.ts",
    "test/unit/GenerateTaskManager.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "运行时序所引路径或导入变化"
  ],
  "sourceFingerprint": "063811180a70bee9f0dd83184e9b57e1e52dee0833f26e7853c20f255fc7f10c",
  "related": [
    "02"
  ]
}
---

# CLI 与知识生产的文件依赖

先看 cli.ts 的三个去向。AppRuntime 准备启动资源，服务容器提供实例，GenerateWorkflow 按传入的模式选实现。切到「全图」再看全量与增量模块怎样回到分派器。

<!-- diagram -->

## 图中术语

箭头从导入方指向被引用文件。类型仅在编译期生效，动态导入记录可用的加载路径。同向合线可能包含多种引用，点选具体编号后可分别检查。

## 沿导入核对使用位置

[首扫](#I-fd379baa9c39)与[重扫](#I-57b6704c7618)都从同一模块取 runGenerateWorkflow。两处调用分别位于 coldstart 与 rescan 的命令回调。再比较[按需加载全量模块](#I-44bbd67ea99b)和[反向注册实现](#I-c80066adcf21)，可以解释为什么图上有回边。

## 为什么 cli.ts 没有直接导入两套扫描实现？

命令声明与函数调用相隔数行。用[首扫声明](#A-59b655bae6b8)核对参数，再看第 762 行的调用。重扫沿[另一处声明](#A-b86991b3fa5b)进入第 948 行。返回到同一张图，选中合并线可逐个查看这两处编号。

GenerateWorkflow 第一次缺少实现时才按模式加载文件。两个实现模块顶层执行 registerGenerateWorkflowImplementation。回边记录注册关系。搜索 generateTaskManager 则要沿容器按名取用，不能把这个字符串当作模块名。核对后台入口时，转到[任务路由](../07/file-dependencies.md)。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-02。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-fd379baa9c39"></a>I-fd379baa9c39 | 动态 · ../lib/recipe-pipeline/generate/GenerateWorkflow.js · alembic coldstart | [bin/cli.ts L758](../../../bin/cli.ts#L758) | 未覆盖，仅验证导入语法 |
| <a id="I-57b6704c7618"></a>I-57b6704c7618 | 动态 · ../lib/recipe-pipeline/generate/GenerateWorkflow.js · alembic rescan | [bin/cli.ts L944](../../../bin/cli.ts#L944) | 未覆盖，仅验证导入语法 |
| <a id="I-e3297f42efea"></a>I-e3297f42efea | 动态 · ../lib/Bootstrap.js · initBootstrap | [bin/cli.ts L2157](../../../bin/cli.ts#L2157) | 未覆盖，仅验证导入语法 |
| <a id="I-98b0e1b937cb"></a>I-98b0e1b937cb | 动态 · ../lib/Bootstrap.js · initContainer | [bin/cli.ts L2178](../../../bin/cli.ts#L2178) | 未覆盖，仅验证导入语法 |
| <a id="I-40f9e2252f10"></a>I-40f9e2252f10 | 动态 · ../lib/injection/ServiceContainer.js · initContainer | [bin/cli.ts L2182](../../../bin/cli.ts#L2182) | 未覆盖，仅验证导入语法 |
| <a id="I-c7358ed8f915"></a>I-c7358ed8f915 | 类型 · ../../injection/ServiceContainer.js | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L49](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L49) | 未覆盖，仅验证导入语法 |
| <a id="I-c80066adcf21"></a>I-c80066adcf21 | 混合 · ./GenerateWorkflow.js | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L84](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L84) | 未覆盖，仅验证导入语法 |
| <a id="I-44bbd67ea99b"></a>I-44bbd67ea99b | 动态 · ./ColdStartWorkflow.js · loadGenerateWorkflowImplementation | [lib/recipe-pipeline/generate/GenerateWorkflow.ts L95](../../../lib/recipe-pipeline/generate/GenerateWorkflow.ts#L95) | 未覆盖，仅验证导入语法 |
| <a id="I-32f2a38a2841"></a>I-32f2a38a2841 | 动态 · ./incremental/IncrementalRescanWorkflow.js · loadGenerateWorkflowImplementation | [lib/recipe-pipeline/generate/GenerateWorkflow.ts L99](../../../lib/recipe-pipeline/generate/GenerateWorkflow.ts#L99) | 未覆盖，仅验证导入语法 |
| <a id="I-4f8c7ea1199d"></a>I-4f8c7ea1199d | 混合 · ../GenerateWorkflow.js | [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L91](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L91) | 未覆盖，仅验证导入语法 |

### 声明与处理函数

| 入口编号 | 命令或路由 | 声明 | 处理函数 |
|---|---|---|---|
| <a id="A-59b655bae6b8"></a>A-59b655bae6b8 | CLI · alembic coldstart | [bin/cli.ts L735](../../../bin/cli.ts#L735) | [bin/cli.ts L745](../../../bin/cli.ts#L745) |
| <a id="A-b86991b3fa5b"></a>A-b86991b3fa5b | CLI · alembic rescan | [bin/cli.ts L925](../../../bin/cli.ts#L925) | [bin/cli.ts L934](../../../bin/cli.ts#L934) |

继续阅读　[CLI 与知识生产](../02/README.md)
