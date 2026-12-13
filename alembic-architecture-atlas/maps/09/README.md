---
{
  "id": "09",
  "title": "项目事实与代码图",
  "question": "规划和生成怎样确认自己读的是同一批代码？",
  "diagramId": "G-09",
  "viewType": "数据流",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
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
    "10",
    "11",
    "12"
  ]
}
---

# 规划和生成怎样确认自己读的是同一批代码？

**核对事实产物的身份，再看四个用途各自的读取回执。** 普通后台首扫可以先采集一次，规划与生成再分别读取。运行中的源码索引另有更新时机。

支付模块和上传模块各有一份 client.ts。审核「请求必须设置超时」时，既要知道这条建议属于哪一份文件，也要知道规划和生成当时看到的文件集合是否一致。

<!-- diagram -->

## 图中术语

**项目事实**包括文件清单、模块归属及关系。**投影**是为某个用途读取的那部分事实。**回执**记录谁在什么入口读了哪份产物。

## 正常路径与成功判据

**先界定范围。** 宿主先验证真实源码根，再建立存储目录，按仓库枚举合格文件。Core 的采集接口接收清单、范围、配置、运行版本和分析请求。宿主写入文件存储后按产物编号与绑定摘要重新打开。

**再对照消费者。** 规划器读取 plan，生成器读取 recipe-generation。维度准备阶段用 dependency-graph 读取依赖，模块服务用 module-coverage 生成目标列表。四种用途按需触发，不要求每次运行都产生四份回执。

**如何复核。** 先比对 artifactId、certificationBindingHash、factsContentHash、sourceVectorHash，再检查各用途的 receiptHash。夹具从持久会话读回四个消费者，内容身份一致，各自的读取回执不同。可对照[生成视图的摘要断言](#E-09-04)与[模块服务的回读结果](#E-09-07)。

| 要核对什么 | 证据 | 看哪一项 |
|---|---|---|
| 计划基于什么输入 | [规划消费](#E-09-03) | 精简后的项目事实 |
| 生成读取的是哪一版 | [重新打开](#E-09-04) | 产物编号和来源摘要 |
| 当前图索引是否重建 | [实时索引](#E-09-08) | 代次与更新动作 |

## 异常与恢复

多个来源都能匹配一条路径时，范围解析会将其标为 ambiguous。补足目录身份后再核对引用。已绑定认证产物的依赖图读取还会对照持久会话，绑定不一致时中止。

另一路是给图查询工具使用的实时源码索引。它在启动时追赶当前源码，未变化时可以复用已有代次。普通索引异常只记录警告，收到取消信号则停止分析。不能把实时索引的新鲜度当作已保存事实的版本。

## 设计取舍与职责边界

认证采集与严格整库发布是两个概念。普通后台首扫也使用认证事实。普通重扫另从共享采集器取得当前清单，由主仓库比较历史路径，详细区别见重扫专题。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-09。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-09-01"></a>E-09-01 | 项目范围 → 文件清单 · 逐仓枚举 | [lib/project-facts/CertifiedProjectFactsRuntime.ts L229](../../../lib/project-facts/CertifiedProjectFactsRuntime.ts#L229) · [lib/project-facts/CertifiedProjectFactsRuntime.ts L268](../../../lib/project-facts/CertifiedProjectFactsRuntime.ts#L268) | 直接覆盖 [test/unit/ProjectContextCertifiedAdapters.test.ts L242](../../../test/unit/ProjectContextCertifiedAdapters.test.ts#L242) 在临时仓库执行真实采集并精确比对清单路径。 |
| <a id="E-09-02"></a>E-09-02 | 文件清单 → 事实产物 · 保存与回读 | [lib/project-facts/CertifiedProjectFactsRuntime.ts L316](../../../lib/project-facts/CertifiedProjectFactsRuntime.ts#L316) · [lib/project-facts/CertifiedProjectFactsRuntime.ts L345](../../../lib/project-facts/CertifiedProjectFactsRuntime.ts#L345) | 直接覆盖 [test/unit/ProjectContextCertifiedAdapters.test.ts L214](../../../test/unit/ProjectContextCertifiedAdapters.test.ts#L214) 实际打开存储产物，核对输入闭包与清单中记录的摘要。 |
| <a id="E-09-03"></a>E-09-03 | 事实产物 → 规划视图 · 规划读取 | [lib/recipe-pipeline/plan/PlanSelectionGate.ts L60](../../../lib/recipe-pipeline/plan/PlanSelectionGate.ts#L60) · [lib/recipe-pipeline/plan/PlanSelectionGate.ts L92](../../../lib/recipe-pipeline/plan/PlanSelectionGate.ts#L92) | 直接覆盖 [test/unit/DaemonJobRunnerPlanGate.test.ts L580](../../../test/unit/DaemonJobRunnerPlanGate.test.ts#L580) 替身的调用参数明确包含规划用途和对应入口，未推断模型行为。 |
| <a id="E-09-04"></a>E-09-04 | 事实产物 → 知识生成视图 · 生成读取 | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L180](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L180) · [lib/project-facts/CertifiedProjectFactsRuntime.ts L392](../../../lib/project-facts/CertifiedProjectFactsRuntime.ts#L392) | 直接覆盖 [test/unit/ProjectContextCertifiedAdapters.test.ts L395](../../../test/unit/ProjectContextCertifiedAdapters.test.ts#L395) 逐个核对四种用途的回执，确认它们引用同一份来源和内容。 |
| <a id="E-09-05"></a>E-09-05 | 项目范围 → 来源消歧 · 核对同名路径 | [lib/project-scope/ProjectScopeAnalysis.ts L269](../../../lib/project-scope/ProjectScopeAnalysis.ts#L269) | 直接覆盖 [test/unit/ProjectScopeAnalysis.test.ts L56](../../../test/unit/ProjectScopeAnalysis.test.ts#L56) 交换同名文件的顺序并改变行号格式，仍明确拒绝歧义路径。 |
| <a id="E-09-06"></a>E-09-06 | 事实产物 → 依赖关系视图 · 检查会话绑定 | [lib/recipe-pipeline/generate/execution/AiDimensionPreparation.ts L116](../../../lib/recipe-pipeline/generate/execution/AiDimensionPreparation.ts#L116) | 直接覆盖 [test/unit/ProjectContextCertifiedAdapters.test.ts L652](../../../test/unit/ProjectContextCertifiedAdapters.test.ts#L652) 重新读取生成会话后，消费者列表中含 dependency-graph 和其余三项。 |
| <a id="E-09-07"></a>E-09-07 | 事实产物 → 模块覆盖视图 · 构造模块目标 | [lib/service/module/ModuleService.ts L273](../../../lib/service/module/ModuleService.ts#L273) | 直接覆盖 [test/unit/ProjectContextCertifiedAdapters.test.ts L437](../../../test/unit/ProjectContextCertifiedAdapters.test.ts#L437) 从旧读取方式切到认证产物，目标返回匹配的产物编号。 |
| <a id="E-09-08"></a>E-09-08 | 项目范围 → 实时源码索引 · 独立更新 | [lib/recipe-pipeline/generate/execution/AiDimensionPreparation.ts L167](../../../lib/recipe-pipeline/generate/execution/AiDimensionPreparation.ts#L167) | 直接覆盖 [test/unit/ProjectContextCertifiedAdapters.test.ts L92](../../../test/unit/ProjectContextCertifiedAdapters.test.ts#L92) 同一夹具再次准备时，断言新旧 generationId 相同。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 路径有歧义 · 多个文件夹都能解释同一路径 | [E-09-05](#E-09-05) | 直接覆盖 · [test/unit/ProjectScopeAnalysis.test.ts L56](../../../test/unit/ProjectScopeAnalysis.test.ts#L56)。交换同名文件的顺序并改变行号格式，仍明确拒绝歧义路径。 |
| 规划和生成对同一份材料作判断 · 各自回执不同，产物与内容摘要一致 | [E-09-01](#E-09-01) → [E-09-02](#E-09-02) → [E-09-03](#E-09-03) → [E-09-04](#E-09-04) | 直接覆盖 · [test/unit/ProjectContextCertifiedAdapters.test.ts L395](../../../test/unit/ProjectContextCertifiedAdapters.test.ts#L395)。逐个核对四种用途的回执，确认它们引用同一份来源和内容。 |
| 已有实时索引 · 实时查询复用了上次的代次 | [E-09-08](#E-09-08) | 直接覆盖 · [test/unit/ProjectContextCertifiedAdapters.test.ts L92](../../../test/unit/ProjectContextCertifiedAdapters.test.ts#L92)。同一夹具再次准备时，断言新旧 generationId 相同。 |

继续阅读　[项目事实与代码图的文件依赖](../09/file-dependencies.md) · [知识生产调度](../10/README.md) · [全量首扫](../11/README.md) · [增量重扫与演化](../12/README.md)
