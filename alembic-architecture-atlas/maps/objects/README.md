---
{
  "id": "objects",
  "title": "核心对象",
  "question": "一次扫描、一条知识和一处源码，分别用什么查？",
  "diagramId": "G-objects",
  "viewType": "对象关系",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/project-scope/ProjectScopeAnalysis.ts",
    "lib/project-facts/CertifiedProjectFactsRuntime.ts",
    "lib/daemon/jobs/DaemonJobRunner.ts",
    "lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts",
    "lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts",
    "lib/http/routes/knowledge.ts",
    "lib/injection/modules/KnowledgeEvolutionModule.ts",
    "lib/injection/modules/InfraModule.ts",
    "lib/daemon/jobs/DaemonJobServices.ts",
    "lib/recipe-pipeline/generate/execution/consumers/DimensionResultConsumer.ts",
    "lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts",
    "lib/recipe-pipeline/generate/incremental/RescanCoverageLedgerWriter.ts",
    "lib/recipe-pipeline/RecipePipelineFacade.ts",
    "lib/recipe-pipeline/plan/PlanSelectionGate.ts"
  ],
  "schemaPaths": [
    "lib/daemon/jobs/DaemonJobWorkflowTypes.ts",
    "lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts",
    "lib/project-facts/ProjectContextWorkflowFacts.ts"
  ],
  "testPaths": [
    "test/unit/ProjectContextCertifiedAdapters.test.ts",
    "test/unit/DaemonJobRunnerPlanGate.test.ts",
    "test/unit/GenerateTaskManager.test.ts",
    "test/unit/GenerateDimensionConsumer.test.ts",
    "test/unit/KnowledgeModuleFileFirst.test.ts",
    "test/unit/ProjectScopeRegistry.test.ts",
    "test/unit/KnowledgeRescanCoverageLedgerWrite.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "对象关系所引路径或导入变化"
  ],
  "sourceFingerprint": "a4c0228c2bb910e4c6cb7727da8e06a557567fa723ed6daf1380ddda56484df6",
  "related": [
    "principles",
    "09",
    "14",
    "19"
  ]
}
---

# 一次扫描、一条知识和一处源码，分别用什么查？

扫描报告说「创建 1 条」。要复盘执行，先取后台任务编号；要查现在的正文，找到知识条目编号；要判断超时约定是否仍然成立，回到它引用的源文件。**这三个标识回答不同的问题。**

<!-- diagram -->

## 图中术语

Project 指项目与数据归属。ProjectContext 提供项目分析所需的文件和关系。Workflow 是执行步骤的编排。Job 是后台任务记录。Session 汇总一轮分析。此处的 Task 指一个维度的任务。

## 从报告追到条目

| 手里有什么 | 下一步能查到什么 | 不能直接推出什么 |
|---|---|---|
| jobId | 后台任务、状态，若有关联则有 [bootstrapSessionId](#E-OBJECTS-02) | 本轮每一条知识的编号 |
| 会话与维度 | [任务集合](#E-OBJECTS-03)、各维度结果、成功提交摘要 | 候选一定已发布 |
| KnowledgeEntry 的 id | 正文、生命周期和可用的来源 | 某个特定查询一定能找到它 |
| SourceRef | 一处源文件或行范围 | 该做法适用于所有场景 |

同一份项目事实可由[普通首扫规划读取](#E-OBJECTS-10)。[后台任务选择工作流](#E-OBJECTS-09)后，只有返回了关联会话才有后续会话编号可查。

**Candidate 和 Recipe** 描述知识在生产与消费中的角色。pending、staging、active 是条目的具体状态。人工发布是一条路径，测试也覆盖了[暂存到期后晋级](#E-OBJECTS-06)。任务结束以后，条目仍可继续演化。

## 同一条来源的三种表示

提交阶段从工具参数中[归并成功提交的来源](#E-OBJECTS-04)。重扫写覆盖记录前，会把带行号的引用还原为文件路径。知识详情则按条目编号另查来源仓库，可能附上漂移状态与新路径。三处数据不能互相替代。

## 异常与恢复

如果分析读过文件却没有覆盖记录，先看候选数和 acceptedSourceRefs。[明确给出空数组](#E-OBJECTS-08)与没传该字段有不同结果。若正文已能读取但没有来源标注，再核对[详情来源查询](#E-OBJECTS-05)与收尾同步。

本册的 Evidence 指支撑具体结论的材料。E 编号用于反查图中的关系，I 编号用于反查代码引用。两者都只在阅读器中使用。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-objects。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-OBJECTS-01"></a>E-OBJECTS-01 | 项目 → 项目事实 · 限定采集范围 | [lib/project-scope/ProjectScopeAnalysis.ts L104](../../../lib/project-scope/ProjectScopeAnalysis.ts#L104) · [lib/project-facts/CertifiedProjectFactsRuntime.ts L229](../../../lib/project-facts/CertifiedProjectFactsRuntime.ts#L229) | 间接覆盖 [test/unit/ProjectContextCertifiedAdapters.test.ts L89](../../../test/unit/ProjectContextCertifiedAdapters.test.ts#L89) 验证投影中的项目根。 |
| <a id="E-OBJECTS-02"></a>E-OBJECTS-02 | 后台任务 → 生成会话 · 记录关联编号 | [lib/daemon/jobs/DaemonJobRunner.ts L168](../../../lib/daemon/jobs/DaemonJobRunner.ts#L168) | 直接覆盖 [test/unit/DaemonJobRunnerPlanGate.test.ts L369](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L369) 断言任务包含 bootstrapSessionId，且仍在运行。 |
| <a id="E-OBJECTS-03"></a>E-OBJECTS-03 | 生成会话 → 维度任务 · 包含多项任务 | [lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts L60](../../../lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts#L60) · [lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts L261](../../../lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts#L261) | 直接覆盖 [test/unit/GenerateTaskManager.test.ts L64](../../../test/unit/GenerateTaskManager.test.ts#L64) 两项任务被取消，摘要分别统计完成、失败与取消。 |
| <a id="E-OBJECTS-04"></a>E-OBJECTS-04 | 维度任务 → 提交材料 · 提取有效来源 | [lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts L49](../../../lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts#L49) · [lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts L142](../../../lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts#L142) | 直接覆盖 [test/unit/GenerateDimensionConsumer.test.ts L139](../../../test/unit/GenerateDimensionConsumer.test.ts#L139) 测试明确对比两条被接受的来源，维度分析文本本身不构成这一断言。 |
| <a id="E-OBJECTS-05"></a>E-OBJECTS-05 | 知识条目 → 详情来源 · 按编号补来源 | [lib/http/routes/knowledge.ts L260](../../../lib/http/routes/knowledge.ts#L260) · [lib/http/routes/knowledge.ts L42](../../../lib/http/routes/knowledge.ts#L42) | 未覆盖  提取成功提交来源的断言不能证明详情路由能重新读出完全相同的集合。 |
| <a id="E-OBJECTS-06"></a>E-OBJECTS-06 | 知识条目 → 暂存晋级 · 满足晋级条件 | [lib/injection/modules/KnowledgeEvolutionModule.ts L39](../../../lib/injection/modules/KnowledgeEvolutionModule.ts#L39) | 直接覆盖 [test/unit/KnowledgeModuleFileFirst.test.ts L97](../../../test/unit/KnowledgeModuleFileFirst.test.ts#L97) 受控暂存夹具晋级后断言 active、发布者和已清除的暂存期限。 |
| <a id="E-OBJECTS-07"></a>E-OBJECTS-07 | 项目 → 后台任务 · 指定存储位置 | [lib/injection/modules/InfraModule.ts L86](../../../lib/injection/modules/InfraModule.ts#L86) · [lib/daemon/jobs/DaemonJobServices.ts L51](../../../lib/daemon/jobs/DaemonJobServices.ts#L51) | 间接覆盖 [test/unit/ProjectScopeRegistry.test.ts L97](../../../test/unit/ProjectScopeRegistry.test.ts#L97) 测试直接核实成员的 jobsDir，未断言作业内容或真实后台进程。 |
| <a id="E-OBJECTS-08"></a>E-OBJECTS-08 | 提交材料 → 覆盖记录 · 按路径计算 | [lib/recipe-pipeline/generate/execution/consumers/DimensionResultConsumer.ts L477](../../../lib/recipe-pipeline/generate/execution/consumers/DimensionResultConsumer.ts#L477) · [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L798](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L798) · [lib/recipe-pipeline/generate/incremental/RescanCoverageLedgerWriter.ts L45](../../../lib/recipe-pipeline/generate/incremental/RescanCoverageLedgerWriter.ts#L45) | 直接覆盖 [test/unit/KnowledgeRescanCoverageLedgerWrite.test.ts L198](../../../test/unit/KnowledgeRescanCoverageLedgerWrite.test.ts#L198) 候选数为一且分析阶段有文件，但 acceptedSourceRefs 为空数组，断言按 no-source-refs 跳过。 |
| <a id="E-OBJECTS-09"></a>E-OBJECTS-09 | 后台任务 → 工作流 · 按任务类型分派 | [lib/daemon/jobs/DaemonJobRunner.ts L162](../../../lib/daemon/jobs/DaemonJobRunner.ts#L162) · [lib/recipe-pipeline/RecipePipelineFacade.ts L28](../../../lib/recipe-pipeline/RecipePipelineFacade.ts#L28) · [lib/recipe-pipeline/RecipePipelineFacade.ts L54](../../../lib/recipe-pipeline/RecipePipelineFacade.ts#L54) | 间接覆盖 [test/unit/DaemonJobRunnerPlanGate.test.ts L586](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L586) 夹具验证普通首扫进入 full，未覆盖所有分派组合。 |
| <a id="E-OBJECTS-10"></a>E-OBJECTS-10 | 工作流 → 项目事实 · 读取规划材料 | [lib/recipe-pipeline/RecipePipelineFacade.ts L54](../../../lib/recipe-pipeline/RecipePipelineFacade.ts#L54) · [lib/recipe-pipeline/plan/PlanSelectionGate.ts L59](../../../lib/recipe-pipeline/plan/PlanSelectionGate.ts#L59) | 直接覆盖 [test/unit/DaemonJobRunnerPlanGate.test.ts L580](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L580) 测试核对了规划消费者身份和调用入口。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 提交来源为空 · 有一条候选，acceptedSourceRefs 为 []，分析阶段有文件 | [E-OBJECTS-08](#E-OBJECTS-08) · 不写覆盖记录 | 直接覆盖 · [test/unit/KnowledgeRescanCoverageLedgerWrite.test.ts L198](../../../test/unit/KnowledgeRescanCoverageLedgerWrite.test.ts#L198)。候选数为一且分析阶段有文件，但 acceptedSourceRefs 为空数组，断言按 no-source-refs 跳过。 |
| 提交材料有来源 · 成功调用携带来源字段 | [E-OBJECTS-04](#E-OBJECTS-04) | 直接覆盖 · [test/unit/GenerateDimensionConsumer.test.ts L139](../../../test/unit/GenerateDimensionConsumer.test.ts#L139)。测试明确对比两条被接受的来源，维度分析文本本身不构成这一断言。 |
| 详情缺少来源 · 条目可以回读，但没有补上来源列表 | [E-OBJECTS-05](#E-OBJECTS-05) | 仅源码 · 未找到该条件的专门断言。提取成功提交来源的断言不能证明详情路由能重新读出完全相同的集合。 |

继续阅读　[设计原则](../principles/README.md) · [项目事实与代码图](../09/README.md) · [候选、审核与发布](../14/README.md) · [取消、中断与恢复](../19/README.md)
