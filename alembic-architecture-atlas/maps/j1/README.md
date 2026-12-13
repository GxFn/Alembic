---
{
  "id": "j1",
  "title": "第一次建立项目上下文",
  "question": "首次启动时，知识文件、检索索引和项目事实怎样准备？",
  "diagramId": "G-j1",
  "viewType": "教学时序",
  "truthKind": "教学推演 · 生产路径与夹具分列",
  "reviewDepth": "关键路径与分支逐条复核",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "bin/cli.ts",
    "lib/cli/SetupService.ts",
    "lib/Bootstrap.ts",
    "lib/daemon/runtime/ProjectRuntimeControl.ts",
    "bin/daemon-server.ts",
    "lib/recipe-pipeline/generate/runtime/UiStartupTasks.ts",
    "lib/http/routes/jobs.ts",
    "lib/recipe-pipeline/RecipePipelineFacade.ts",
    "lib/recipe-pipeline/plan/PlanSelectionGate.ts",
    "lib/project-scope/ProjectScopeAnalysis.ts",
    "lib/project-facts/CertifiedProjectFactsRuntime.ts"
  ],
  "schemaPaths": [
    "lib/project-scope/ProjectScopeAnalysis.ts"
  ],
  "testPaths": [
    "test/integration/GenerateLifecycle.test.ts",
    "test/unit/ProjectRuntimeControl.test.ts",
    "test/unit/UiStartupRecipeGeneration.test.ts",
    "test/unit/DaemonJobRunnerPlanGate.test.ts",
    "test/unit/ProjectContextCertifiedAdapters.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "教学时序所引路径或导入变化"
  ],
  "sourceFingerprint": "868213358ba952b96fc272969a03972910017f7d85ade6d702eaab773a806ab3",
  "related": [
    "05",
    "03",
    "09",
    "j2"
  ]
}
---

# 首次启动时，知识文件、检索索引和项目事实怎样准备？

**准备工作区、启动服务和发起分析是三次不同的动作。** 假设你刚接手一个有现成 Markdown 的团队项目，网页能看到旧条目并不意外。即使没有新一轮扫描，初始化也可以读取已有文件。

<!-- diagram -->

## 图中术语

setup 准备工作区，start 激活本地服务。本文的「启动维护」处理已有知识与索引。「项目事实」由分析入口按指定范围采集。

## 三次动作各自留下什么

| 动作 | 重点查看 | 不要据此推断 |
|---|---|---|
| [初始化](#E-J1-02) | 数据根、数据库步骤与各项结果 | 向量索引已经完成 |
| [新进程就绪](#E-J1-07) | 服务地址和稍后的维护报告 | 已经挖掘了新知识 |
| [普通后台首扫规划](#E-J1-03) | 项目范围、清单、模块、所选维度 | 模型已经提交候选 |

## 异常与恢复

setup 的循环收集每一步的返回值。向量服务未注册时，步骤返回 skipped；异常也可能被转成 warning。两种情况都可能出现在[没有抛错的步骤](#E-J1-05)中。若没有搜索结果，先看维护报告和条目，避免拿全量重建当成探测手段。

## 对同一份历史知识的两次处理

初始化中的同步调用 `sync`。后台另有 `syncAll` 和到期暂存检查，向量维护与关键词刷新分别记录结果。后台任务开始时间不保证晚于所有维护完成，图中按用途分段阅读。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-j1。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-J1-01"></a>E-J1-01 | 终端 → 初始化服务 · 安排五步 | [bin/cli.ts L130](../../../bin/cli.ts#L130) · [lib/cli/SetupService.ts L186](../../../lib/cli/SetupService.ts#L186) | 未覆盖  构造器的模式测试无法证明完整的五步执行和汇总。 |
| <a id="E-J1-02"></a>E-J1-02 | 初始化服务 → 本地运行时 · 同步已有文件 | [lib/cli/SetupService.ts L580](../../../lib/cli/SetupService.ts#L580) · [lib/cli/SetupService.ts L630](../../../lib/cli/SetupService.ts#L630) · [lib/Bootstrap.ts L203](../../../lib/Bootstrap.ts#L203) | 间接覆盖 [test/integration/GenerateLifecycle.test.ts L55](../../../test/integration/GenerateLifecycle.test.ts#L55) 仅检查数据库实例可用。setup 的同步参数与 finally 由源码核对。 |
| <a id="E-J1-05"></a>E-J1-05 | 初始化服务 → 终端 · 阅读分项结果 | [lib/cli/SetupService.ts L209](../../../lib/cli/SetupService.ts#L209) · [lib/cli/SetupService.ts L244](../../../lib/cli/SetupService.ts#L244) · [lib/cli/SetupService.ts L745](../../../lib/cli/SetupService.ts#L745) | 未覆盖  未找到同时核对汇总计数和向量跳过原因的用例。 |
| <a id="E-J1-06"></a>E-J1-06 | 终端 → 本地运行时 · 另行启动服务 | [bin/cli.ts L93](../../../bin/cli.ts#L93) · [lib/daemon/runtime/ProjectRuntimeControl.ts L261](../../../lib/daemon/runtime/ProjectRuntimeControl.ts#L261) · [bin/daemon-server.ts L109](../../../bin/daemon-server.ts#L109) · [bin/daemon-server.ts L213](../../../bin/daemon-server.ts#L213) | 间接覆盖 [test/unit/ProjectRuntimeControl.test.ts L674](../../../test/unit/ProjectRuntimeControl.test.ts#L674) 控制器的启动替身验证目标就绪，未执行完整启动命令。 |
| <a id="E-J1-07"></a>E-J1-07 | 本地运行时 → 启动维护 · 后台刷新 | [bin/daemon-server.ts L225](../../../bin/daemon-server.ts#L225) · [lib/recipe-pipeline/generate/runtime/UiStartupTasks.ts L49](../../../lib/recipe-pipeline/generate/runtime/UiStartupTasks.ts#L49) · [lib/recipe-pipeline/generate/runtime/UiStartupTasks.ts L94](../../../lib/recipe-pipeline/generate/runtime/UiStartupTasks.ts#L94) · [lib/recipe-pipeline/generate/runtime/UiStartupTasks.ts L186](../../../lib/recipe-pipeline/generate/runtime/UiStartupTasks.ts#L186) | 间接覆盖 [test/unit/UiStartupRecipeGeneration.test.ts L13](../../../test/unit/UiStartupRecipeGeneration.test.ts#L13) 夹具只确认调用维护函数，没有验证每项维护都完成。 |
| <a id="E-J1-08"></a>E-J1-08 | 启动维护 → 本地运行时 · 返回维护报告 | [lib/recipe-pipeline/generate/runtime/UiStartupTasks.ts L116](../../../lib/recipe-pipeline/generate/runtime/UiStartupTasks.ts#L116) · [lib/recipe-pipeline/generate/runtime/UiStartupTasks.ts L160](../../../lib/recipe-pipeline/generate/runtime/UiStartupTasks.ts#L160) · [bin/daemon-server.ts L232](../../../bin/daemon-server.ts#L232) | 直接覆盖 [test/unit/UiStartupRecipeGeneration.test.ts L14](../../../test/unit/UiStartupRecipeGeneration.test.ts#L14) 夹具维护结果为 planned，活跃代次为空。并未生成真实向量。 |
| <a id="E-J1-03"></a>E-J1-03 | 本地运行时 → 项目事实 · 读取分析范围 | [lib/http/routes/jobs.ts L289](../../../lib/http/routes/jobs.ts#L289) · [lib/recipe-pipeline/RecipePipelineFacade.ts L54](../../../lib/recipe-pipeline/RecipePipelineFacade.ts#L54) · [lib/recipe-pipeline/plan/PlanSelectionGate.ts L59](../../../lib/recipe-pipeline/plan/PlanSelectionGate.ts#L59) · [lib/project-scope/ProjectScopeAnalysis.ts L104](../../../lib/project-scope/ProjectScopeAnalysis.ts#L104) | 间接覆盖 [test/unit/DaemonJobRunnerPlanGate.test.ts L580](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L580) 断言计划消费者重新打开事实，HTTP 触发过程按调用链核实。 |
| <a id="E-J1-04"></a>E-J1-04 | 项目事实 → 本地运行时 · 回读文件清单 | [lib/project-facts/CertifiedProjectFactsRuntime.ts L268](../../../lib/project-facts/CertifiedProjectFactsRuntime.ts#L268) · [lib/project-facts/CertifiedProjectFactsRuntime.ts L354](../../../lib/project-facts/CertifiedProjectFactsRuntime.ts#L354) · [lib/recipe-pipeline/plan/PlanSelectionGate.ts L75](../../../lib/recipe-pipeline/plan/PlanSelectionGate.ts#L75) | 直接覆盖 [test/unit/ProjectContextCertifiedAdapters.test.ts L242](../../../test/unit/ProjectContextCertifiedAdapters.test.ts#L242) 断言清单中的相对路径与夹具预期相符。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 向量服务未注册 · 向量步骤返回 skipped | [E-J1-01](#E-J1-01) → [E-J1-05](#E-J1-05) | 仅源码 · 未找到该条件的专门断言。未找到同时核对汇总计数和向量跳过原因的用例。 |
| 没有活跃代次 · 启动维护报告 planned | [E-J1-06](#E-J1-06) → [E-J1-07](#E-J1-07) → [E-J1-08](#E-J1-08) | 直接覆盖 · [test/unit/UiStartupRecipeGeneration.test.ts L14](../../../test/unit/UiStartupRecipeGeneration.test.ts#L14)。夹具维护结果为 planned，活跃代次为空。并未生成真实向量。 |
| 已有仓库数据 · 数据库步骤执行过 sync | [E-J1-01](#E-J1-01) → [E-J1-02](#E-J1-02) | 间接覆盖 · [test/integration/GenerateLifecycle.test.ts L55](../../../test/integration/GenerateLifecycle.test.ts#L55)。仅检查数据库实例可用。setup 的同步参数与 finally 由源码核对。 |

继续阅读　[工作空间与 Ghost](../05/README.md) · [运行时启动与关闭](../03/README.md) · [项目事实与代码图](../09/README.md) · [从终端选择扫描方式](../j2/README.md)
