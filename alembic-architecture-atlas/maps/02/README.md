---
{
  "id": "02",
  "title": "CLI 与知识生产",
  "question": "为什么扫描完成了，却没有生成 AI 知识？",
  "diagramId": "G-02",
  "viewType": "运行时序",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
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
    "03",
    "04",
    "10",
    "11",
    "12"
  ]
}
---

# 为什么扫描完成了，却没有生成 AI 知识？

**先确认入口，再看 `--wait`。** 在终端直接执行普通 `coldstart` 时，省略这个选项会跳过异步维度填充。文件统计是扫描报告的一部分，不能证明模型已提交任何候选。

假设你在排查一条没有出现的超时规范。先看图中第 5 步的[实际传参](#E-02-05)，再按第 8 步的[终端计数方式](#E-02-08)解释输出。无需重新执行首扫。

<!-- diagram -->

## 图中术语

AppRuntime 打开基础资源。服务容器按名称提供对象。工作流负责执行顺序。维度是一类分析问题，例如网络约定。一次会话汇总多个维度任务。

## 从命令到执行函数

命令行解析器 Commander 将目录和选项交给处理函数。`initContainer` 按需切换工作目录并配置写入范围。随后等待 AppRuntime 打开数据库、装配审计和网关，再把这些实例交给容器。

命令传入 `mode: full`。生成工作流先找已注册的函数。首次加载全量模块时，文件末尾的注册代码把实现挂到 full 名下。文件图中的双向引用来自这次[加载与注册](#E-02-06)。

## 同一条超时约定，两个首扫入口

同事在终端看见 **succeeded**，你在网页收到 **202**，两人都没有查到超时规范。先问两人有没有在同一项目操作，再分别追下面两条路径。这里比较普通首扫，严格重建有[独立的授权与提交步骤](../22/README.md)。

| 核对点 | 终端直接运行 | 网页请求后台 |
|---|---|---|
| 声明和处理器 | [coldstart](#A-59b655bae6b8) 取出选项，直接调 `runGenerateWorkflow` | [POST /api/v1/jobs/bootstrap](#A-b14c904f2941) 校验请求，入队后返回 `jobId` |
| 谁先做决定 | CLI 传入 `mode: full` 和 `skipAsyncFill: !opts.wait` | 后台执行器先做[首扫规划](../10/README.md)，再交给 full 实现 |
| 何时继续等待 | 要有 `--wait` 且返回 `bootstrapSession` 才会轮询 | 202 只确认受理。沿 `statusUrl` 读取 Job，若仍在运行可见关联的 `bootstrapSessionId` |
| 什么算完成 | `done` 包含 completed 和 failed；succeeded 只统计状态为 completed 的任务 | 对已经关联的会话，`completed_with_errors` 且 `summary.completed > 0` 可以归为 [Job completed](../19/README.md) |
| 最终查什么 | 维度任务的 `result.type`、`result.reason` 和被接受的提交 | 同一任务的会话摘要、失败或取消项、提交记录与可回读编号 |

## 为什么 succeeded 仍可能没有模型产出

1. **有没有派发？** 省略 `--wait` 时，普通 CLI 首扫跳过维度填充。[允许填充](#E-02-07)也不能保证创建了可轮询的会话。会话初始化失败会记录警告并返回 null，派发器仍可能被调用。
2. **有没有执行模型？** 模型或必需服务不可用时，准备函数为本轮维度发出 `type: skipped`、`reason: ai-unavailable`。它不带失败状态。对仍在运行、编号匹配的任务，事件分发器可能调用 `markTaskCompleted`。任务保存原始结果并把状态设为 completed。CLI 随后按状态累计 succeeded。打开[终端与事件归类的源码](#E-02-08)，从计数回查 `task.result`；仅凭这个计数无法证明发生过推理。
3. **有没有形成候选？** 先找成功提交及其来源，再按编号回读条目。只有分析文字、回复结束或出现会话编号时，还缺[提交证据](../13/README.md)。
4. **能否被消费？** 发布后按编号核实正文。再看 `searchFreshness` 和独立查询返回的 `items`、`actualMode`、`semanticUsed`。若要自动检查超时，还要有适用于请求语言的规则，并在 `violations` 中核对 `ruleId`。这两种验收分别见[检索](../16/README.md)和 [Guard](../17/README.md)。

## 异常与恢复

**先看原记录，不要重复首扫验证开关。** 普通全量路径在判断维度填充之前已经请求重置。终端拿不到带任务列表的状态会跳出轮询。若已经得到 202，请保留编号，用[任务详情和事件](../07/README.md)复核执行结果。

只想更新已有知识时，可对照 [rescan 命令](#A-b86991b3fa5b)和 [POST /api/v1/jobs/rescan](#A-a882c38180c8)。重扫在维度填充之前还有独立的演化审核条件。不能据 `--wait` 的取值断定这次重扫有没有调用模型。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-02。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-02-01"></a>E-02-01 | 命令行 → 启动运行时 · 解析项目根 | [bin/cli.ts L745](../../../bin/cli.ts#L745) · [bin/cli.ts L2169](../../../bin/cli.ts#L2169) · [lib/Bootstrap.ts L79](../../../lib/Bootstrap.ts#L79) | 间接覆盖 [test/integration/GenerateLifecycle.test.ts L97](../../../test/integration/GenerateLifecycle.test.ts#L97) 测试检查路径配置调用不抛错，未断言 CLI 解析出的根或当前目录。 |
| <a id="E-02-02"></a>E-02-02 | 启动运行时 → 命令行 · 交回基础组件 | [lib/Bootstrap.ts L123](../../../lib/Bootstrap.ts#L123) · [bin/cli.ts L2156](../../../bin/cli.ts#L2156) | 间接覆盖 [test/integration/GenerateLifecycle.test.ts L33](../../../test/integration/GenerateLifecycle.test.ts#L33) 断言初始化后的网关存在，没有从 CLI 发起请求。 |
| <a id="E-02-03"></a>E-02-03 | 命令行 → 服务容器 · 注入并注册 | [bin/cli.ts L2182](../../../bin/cli.ts#L2182) · [lib/injection/ServiceContainer.ts L72](../../../lib/injection/ServiceContainer.ts#L72) | 间接覆盖 [test/integration/ServiceContainer.test.ts L93](../../../test/integration/ServiceContainer.test.ts#L93) 断言数据库服务可解析，未覆盖命令行传参。 |
| <a id="E-02-04"></a>E-02-04 | 服务容器 → 命令行 · 初始化返回 | [lib/injection/ServiceContainer.ts L130](../../../lib/injection/ServiceContainer.ts#L130) · [bin/cli.ts L2182](../../../bin/cli.ts#L2182) · [bin/cli.ts L758](../../../bin/cli.ts#L758) | 间接覆盖 [test/integration/ServiceContainer.test.ts L93](../../../test/integration/ServiceContainer.test.ts#L93) 检查数据库服务可解析，未断言日志器取得或独立进程。 |
| <a id="E-02-05"></a>E-02-05 | 命令行 → 生成工作流 · 传入等待开关 | [bin/cli.ts L762](../../../bin/cli.ts#L762) · [lib/recipe-pipeline/generate/GenerateWorkflow.ts L64](../../../lib/recipe-pipeline/generate/GenerateWorkflow.ts#L64) | 间接覆盖 [test/unit/GenerateWorkflow.test.ts L117](../../../test/unit/GenerateWorkflow.test.ts#L117) 断言源码含跳过开关，没有执行两组 CLI 参数。 |
| <a id="E-02-06"></a>E-02-06 | 生成工作流 → 首扫实现 · 加载全量实现 | [lib/recipe-pipeline/generate/GenerateWorkflow.ts L86](../../../lib/recipe-pipeline/generate/GenerateWorkflow.ts#L86) · [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L400](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L400) | 间接覆盖 [test/unit/GenerateWorkflow.test.ts L41](../../../test/unit/GenerateWorkflow.test.ts#L41) 模拟注册器精确检查了 full 与函数的绑定；动态导入、缓存复用和失败仍需分别核对。 |
| <a id="E-02-07"></a>E-02-07 | 首扫实现 → 生成工作流 · 派发或跳过 | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L156](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L156) · [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L221](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L221) · [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L303](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L303) · [lib/recipe-pipeline/generate/execution/AiDimensionDispatcher.ts L24](../../../lib/recipe-pipeline/generate/execution/AiDimensionDispatcher.ts#L24) · [lib/recipe-pipeline/generate/execution/TaskManagerDispatch.ts L36](../../../lib/recipe-pipeline/generate/execution/TaskManagerDispatch.ts#L36) · [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L336](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L336) · [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L388](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L388) | 间接覆盖 [test/unit/GenerateWorkflow.test.ts L117](../../../test/unit/GenerateWorkflow.test.ts#L117) 源码断言检查开关，不能证明 AI 任务真的执行。 |
| <a id="E-02-08"></a>E-02-08 | 生成工作流 → 命令行 · 核对结束状态 | [bin/cli.ts L841](../../../bin/cli.ts#L841) · [bin/cli.ts L873](../../../bin/cli.ts#L873) · [lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts L30](../../../lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts#L30) · [lib/recipe-pipeline/generate/execution/AiDimensionPreparation.ts L238](../../../lib/recipe-pipeline/generate/execution/AiDimensionPreparation.ts#L238) · [lib/recipe-pipeline/generate/runtime/GenerateEventEmitter.ts L61](../../../lib/recipe-pipeline/generate/runtime/GenerateEventEmitter.ts#L61) · [lib/recipe-pipeline/generate/runtime/GenerateEventEmitter.ts L188](../../../lib/recipe-pipeline/generate/runtime/GenerateEventEmitter.ts#L188) · [lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts L473](../../../lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts#L473) · [bin/cli.ts L905](../../../bin/cli.ts#L905) · [lib/recipe-pipeline/generate/execution/TaskManagerDispatch.ts L36](../../../lib/recipe-pipeline/generate/execution/TaskManagerDispatch.ts#L36) | 间接覆盖 [test/unit/GenerateEventEmitter.test.ts L34](../../../test/unit/GenerateEventEmitter.test.ts#L34) 负例只验证特定失败状态会被记为失败。跳过原因、任务归类与 CLI 计数来自这几处生产分支的交叉核对，尚无贯穿三者的直接断言。 |

### 声明与处理函数

| 入口编号 | 命令或路由 | 声明 | 处理函数 |
|---|---|---|---|
| <a id="A-59b655bae6b8"></a>A-59b655bae6b8 | CLI · alembic coldstart | [bin/cli.ts L735](../../../bin/cli.ts#L735) | [bin/cli.ts L745](../../../bin/cli.ts#L745) |
| <a id="A-b86991b3fa5b"></a>A-b86991b3fa5b | CLI · alembic rescan | [bin/cli.ts L925](../../../bin/cli.ts#L925) | [bin/cli.ts L934](../../../bin/cli.ts#L934) |
| <a id="A-b14c904f2941"></a>A-b14c904f2941 | POST · /api/v1/jobs/bootstrap | [lib/http/routes/jobs.ts L289](../../../lib/http/routes/jobs.ts#L289) | [lib/http/routes/jobs.ts L289](../../../lib/http/routes/jobs.ts#L289) |
| <a id="A-a882c38180c8"></a>A-a882c38180c8 | POST · /api/v1/jobs/rescan | [lib/http/routes/jobs.ts L314](../../../lib/http/routes/jobs.ts#L314) | [lib/http/routes/jobs.ts L314](../../../lib/http/routes/jobs.ts#L314) |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 未带 --wait · 普通 CLI 首扫，已打印文件分析报告 | [E-02-01](#E-02-01) → [E-02-02](#E-02-02) → [E-02-03](#E-02-03) → [E-02-04](#E-02-04) → [E-02-05](#E-02-05) | 间接覆盖 · [test/unit/GenerateWorkflow.test.ts L117](../../../test/unit/GenerateWorkflow.test.ts#L117)。断言源码含跳过开关，没有执行两组 CLI 参数。 |
| 带 --wait · 已有可执行维度并收到会话 | [E-02-01](#E-02-01) → [E-02-02](#E-02-02) → [E-02-03](#E-02-03) → [E-02-04](#E-02-04) → [E-02-05](#E-02-05) → [E-02-06](#E-02-06) → [E-02-07](#E-02-07) | 间接覆盖 · [test/unit/GenerateWorkflow.test.ts L117](../../../test/unit/GenerateWorkflow.test.ts#L117)。源码断言检查开关，不能证明 AI 任务真的执行。 |
| 部分维度失败 · 任务都已结束，至少一项 failed | [E-02-01](#E-02-01) → [E-02-02](#E-02-02) → [E-02-03](#E-02-03) → [E-02-04](#E-02-04) → [E-02-05](#E-02-05) → [E-02-06](#E-02-06) → [E-02-07](#E-02-07) → [E-02-08](#E-02-08) | 间接覆盖 · [test/unit/GenerateTaskManager.test.ts L183](../../../test/unit/GenerateTaskManager.test.ts#L183)。夹具仅验证失败任务的摘要计数。CLI 的 completed 加 failed 结束条件和 succeeded 计数由两段终端循环源码证明。 |

继续阅读　[CLI 与知识生产的文件依赖](../02/file-dependencies.md) · [运行时启动与关闭](../03/README.md) · [容器与服务生命周期](../04/README.md) · [知识生产调度](../10/README.md) · [全量首扫](../11/README.md) · [增量重扫与演化](../12/README.md)
