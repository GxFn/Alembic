---
{
  "id": "12",
  "title": "增量重扫与演化",
  "question": "网络封装改名和只改正文，重扫看到的差异一样吗？",
  "diagramId": "G-12",
  "viewType": "数据流",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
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
    "11",
    "14",
    "15",
    "16"
  ]
}
---

# 网络封装改名和只改正文，重扫看到的差异一样吗？

**这份文件差异按相对路径计算。** 改名通常表现为旧路径消失、新路径出现；只改正文时路径集合未变。来源核对、证据审计和是否补写知识还有各自的判断。

客户端文件从 client.ts 移到 net/client.ts，随后开发者又修改了超时值。如果第二次重扫显示文件列表未变，先确认它比较的字段，再判断旧规范是否还可靠。

<!-- diagram -->

## 图中术语

**知识快照**保存先前可供消费的条目。**文件快照**保存上一次的文件清单。**执行集合**可以包含只做验证的维度，**产出集合**才是拟补写的部分。

## 正常路径与成功判据

**清理与输入。** 默认意图使用 rescan-clean，强制意图使用 force-rescan。两个宿主清理函数都尝试清理候选、项目技能、百科、向量目录及旧报告，并按状态删除部分知识记录。正式 Recipe 目录未被列入清空清单。两条路径都没有直接清除来源表、增量快照及覆盖账本。

**清单与引用。** 工作流先请求知识存储同步，再取得当前项目事实。无历史清单时请求全量评估；已有清单时按相对路径求增删。来源协调器另行尝试核对、识别改名并应用修复。影响规划器使用文件差异，提交可直接判断的影响项，再把剩下的候选交给可用的演化服务。

**执行与产出。** 旧条目、审计结果、变更清单和请求维度共同进入重扫计划。测试中 api 只验证，ui 补写，storage 跳过。查看执行维度数量时，要同时核实每个维度的模式与新增预算。

| 测试维度 | 覆盖数／目标 | 计划行为 |
|---|---|---|
| api | 2／2 | 复核旧条目，不安排新增 |
| ui | 1／2 | 可新增 1 条 |
| storage | 2／2 | 跳过 |

以上为[计划测试的三个决定](#E-12-04)，数量不代表当前项目的扫描结果。

## 异常与恢复

[路径不变](#E-12-06)不能证明正文不变。主仓库这段比较把 modified 初始化为空，并未在这里逐文件核对内容摘要。取不到知识快照时也可能得到零条，请先检查日志。

来源协调或影响规划失败时有警告后继续的分支。报告仍能生成，不能据此确认改名已被修复。若出现提交超时，要先按条目和来源核对原有结果。

## 设计取舍与职责边界

文件差异只是计划输入。重扫可以验证旧知识、提出演化建议或生成新内容。[演化审计](#E-12-03)位于维度填充开关之前，因此没有 `--wait` 也不能保证全程没有模型请求。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-12。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-12-01"></a>E-12-01 | 重扫意图 → 知识快照 · 确定清理策略 | [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L215](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L215) · [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L232](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L232) · [lib/service/cleanup/CleanupService.ts L533](../../../lib/service/cleanup/CleanupService.ts#L533) · [lib/service/cleanup/CleanupService.ts L587](../../../lib/service/cleanup/CleanupService.ts#L587) | 间接覆盖 [test/unit/KnowledgeRescanIntent.test.ts L15](../../../test/unit/KnowledgeRescanIntent.test.ts#L15) 断言默认清理策略和填充开关，未验证所有清理动作或快照内容。 |
| <a id="E-12-07"></a>E-12-07 | 重扫意图 → 清理范围 · 保留哪些数据 | [lib/service/cleanup/CleanupService.ts L153](../../../lib/service/cleanup/CleanupService.ts#L153) · [lib/service/cleanup/CleanupService.ts L391](../../../lib/service/cleanup/CleanupService.ts#L391) · [lib/service/cleanup/CleanupService.ts L478](../../../lib/service/cleanup/CleanupService.ts#L478) | 间接覆盖 [test/unit/CleanupService.test.ts L159](../../../test/unit/CleanupService.test.ts#L159) 仅验证普通重扫未直接清空来源表，不证明所有文件均保留。 |
| <a id="E-12-06"></a>E-12-06 | 当前文件清单 → 路径差异 · 只比较路径 | [lib/project-facts/ProjectContextWorkflowFacts.ts L277](../../../lib/project-facts/ProjectContextWorkflowFacts.ts#L277) · [lib/project-facts/ProjectContextWorkflowFacts.ts L817](../../../lib/project-facts/ProjectContextWorkflowFacts.ts#L817) | 未覆盖  没有找到同路径仅改正文后直接验证本地 modified 字段的断言，按算法核实。 |
| <a id="E-12-02"></a>E-12-02 | 当前文件清单 → 来源协调 · 修复改名 | [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L280](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L280) · [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L315](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L315) · [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L354](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L354) | 未覆盖  没有用例在一次完整重扫中同时验证改名、来源表和条目文件。 |
| <a id="E-12-03"></a>E-12-03 | 路径差异 → 演化审计 · 过滤已处理项 | [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L381](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L381) · [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L406](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L406) · [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L458](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L458) | 未覆盖  按生产分支核对，没有把演化服务的单独用例解释为完整重扫验证。 |
| <a id="E-12-08"></a>E-12-08 | 知识快照 → 证据审计 · 核对旧条目 | [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L475](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L475) | 间接覆盖 [test/unit/KnowledgeRescanPlan.test.ts L100](../../../test/unit/KnowledgeRescanPlan.test.ts#L100) 覆盖断言以预先构造的审计摘要为输入，未运行真实审计。 |
| <a id="E-12-04"></a>E-12-04 | 证据审计 → 重扫计划 · 区分核实与新增 | [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L511](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L511) · [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L571](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L571) | 直接覆盖 [test/unit/KnowledgeRescanPlan.test.ts L105](../../../test/unit/KnowledgeRescanPlan.test.ts#L105) 夹具直接断言 api 只验证、ui 产出、storage 跳过三个决定。 |
| <a id="E-12-09"></a>E-12-09 | 路径差异 → 重扫计划 · 传入受影响维度 | [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L518](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L518) | 未覆盖  通用计划用例没有验证主仓如何把快照字段翻译为工作流参数。 |
| <a id="E-12-05"></a>E-12-05 | 重扫计划 → 维度执行 · 决定是否派发 | [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L678](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L678) · [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L772](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L772) · [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L822](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L822) | 间接覆盖 [test/unit/GenerateWorkflow.test.ts L115](../../../test/unit/GenerateWorkflow.test.ts#L115) 只检查源码存在内联判断函数，未直接运行两种派发模式。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 同路径改值 · 文件名不变，只修改超时时间 | [E-12-06](#E-12-06) | 仅源码 · 未找到该条件的专门断言。没有找到同路径仅改正文后直接验证本地 modified 字段的断言，按算法核实。 |
| 文件改名 · 旧路径消失，新路径出现 | [E-12-06](#E-12-06) → [E-12-02](#E-12-02) | 仅源码 · 未找到该条件的专门断言。没有用例在一次完整重扫中同时验证改名、来源表和条目文件。 |
| 快照缺失 · 尚无上一次清单用于比较 | [E-12-06](#E-12-06) | 仅源码 · 未找到该条件的专门断言。首次无历史清单进入全量评估的分支按本地实现核对。 |
| 只核实 · 夹具中 api 已有覆盖，但仍需验证 | [E-12-08](#E-12-08) → [E-12-04](#E-12-04) | 直接覆盖 · [test/unit/KnowledgeRescanPlan.test.ts L105](../../../test/unit/KnowledgeRescanPlan.test.ts#L105)。夹具直接断言 api 只验证、ui 产出、storage 跳过三个决定。 |
| 需要补写 · 夹具中 ui 维度低于目标 | [E-12-08](#E-12-08) → [E-12-04](#E-12-04) | 直接覆盖 · [test/unit/KnowledgeRescanPlan.test.ts L105](../../../test/unit/KnowledgeRescanPlan.test.ts#L105)。夹具直接断言 api 只验证、ui 产出、storage 跳过三个决定。 |
| 未启用等待 · 没有派发普通维度填充 | [E-12-03](#E-12-03) · 未确认演化执行 | 仅源码 · 未找到该条件的专门断言。等待选项不决定是否有演化候选；未确认命中时不推断已调用演化模型。 |

继续阅读　[增量重扫与演化的文件依赖](../12/file-dependencies.md) · [全量首扫](../11/README.md) · [候选、审核与发布](../14/README.md) · [Markdown 与 SQLite](../15/README.md) · [检索与向量索引](../16/README.md)
