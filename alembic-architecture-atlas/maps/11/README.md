---
{
  "id": "11",
  "title": "全量首扫",
  "question": "第一次扫描得到空报告，原来的知识还在吗？",
  "diagramId": "G-11",
  "viewType": "运行时序",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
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
    "02",
    "09",
    "10",
    "22"
  ]
}
---

# 第一次扫描得到空报告，原来的知识还在吗？

**普通首扫先请求重置，再检查生成阶段的项目事实是否为空。** 没有分析结果也可能已经移动知识目录、清理数据表。下面只跟踪普通分支。

团队把一个网络模块从多目录项目中移走，误选旧根发起首扫。结果没有文件可分析。要判断已有资料能否找回，先核对数据根和清理记录，再追踪生成阶段。

<!-- diagram -->

## 图中术语

**数据根**存放数据库和知识目录。**工作流会话**保留分析事实。**生成会话**跟踪维度任务。**维度**是一类分析问题。

## 正常路径与成功判据

**进入重置之前。** 后台普通请求会先通过规划，CLI 则可直接调用 full。严格请求在首扫函数开头转交专用编排器。以下从普通首扫已经开始执行的位置读起。

**先看清理范围。** CleanupService 尝试把四类内容移入 `.asd/.trash`，导出部分业务表，再按顺序清表。清理通过后，首扫复用已有认证产物或重新采集，按生成用途读取。若存在调用方已经给出的普通事实对象，也可直接使用。

**再看任务。** 输入非空才选择维度。显式维度优先于计划；没有两者才使用基础集合。程序随后保存工作流会话并尝试创建维度任务。允许填充时，先登记完成监听，再异步派发。返回的报告可以早于模型结果。

## 异常与恢复

[关键表清理失败](#E-11-02)会阻断后续构建。移动单个文件失败有记录警告后继续的路径；导出只选部分表，不能把回收目录当作完整备份。遇到中断应先核对哪些文件和表已改变。

[空项目提前返回](#E-11-03)发生在判断维度和派发之前。没有 `--wait` 的普通 CLI 首扫仍会走重置分支，跳过的是后面的维度填充。

## 设计取舍与职责边界

来源协调和向量维护分别接收完成事件。部分维度失败也可能已有条目需要补齐来源。向量维护失败时要核实仍然生效的代次。跳过填充的分支则直接尝试向量维护。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-11。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-11-01"></a>E-11-01 | 普通首扫 → 清理服务 · 请求全量重置 | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L126](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L126) · [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L156](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L156) · [lib/service/cleanup/CleanupService.ts L217](../../../lib/service/cleanup/CleanupService.ts#L217) | 间接覆盖 [test/unit/CleanupService.test.ts L55](../../../test/unit/CleanupService.test.ts#L55) 清理服务的表删除有断言，未执行完整的首扫请求。 |
| <a id="E-11-02"></a>E-11-02 | 清理服务 → 普通首扫 · 清表成功才继续 | [lib/service/cleanup/CleanupService.ts L239](../../../lib/service/cleanup/CleanupService.ts#L239) · [lib/service/cleanup/CleanupService.ts L324](../../../lib/service/cleanup/CleanupService.ts#L324) · [lib/service/cleanup/CleanupService.ts L683](../../../lib/service/cleanup/CleanupService.ts#L683) | 直接覆盖 [test/unit/CleanupService.test.ts L134](../../../test/unit/CleanupService.test.ts#L134) 模拟任务事件表删除失败，断言全量重置明确拒绝继续。 |
| <a id="E-11-03"></a>E-11-03 | 普通首扫 → 项目事实 · 读取并检查为空 | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L180](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L180) · [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L221](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L221) · [lib/project-facts/CertifiedProjectFactsRuntime.ts L489](../../../lib/project-facts/CertifiedProjectFactsRuntime.ts#L489) | 未覆盖  没有对真实空项目先做破坏性重置再断言结果的用例，执行次序按生产代码核对。 |
| <a id="E-11-04"></a>E-11-04 | 普通首扫 → 项目事实 · 选择维度 | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L230](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L230) · [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L429](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L429) | 直接覆盖 [test/unit/ColdStartPlanSelection.test.ts L57](../../../test/unit/ColdStartPlanSelection.test.ts#L57) 显式请求和计划选择不同，断言最终只采用显式维度。 |
| <a id="E-11-08"></a>E-11-08 | 普通首扫 → 生成任务 · 尝试创建会话 | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L268](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L268) · [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L303](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L303) · [lib/recipe-pipeline/generate/execution/TaskManagerDispatch.ts L36](../../../lib/recipe-pipeline/generate/execution/TaskManagerDispatch.ts#L36) | 未覆盖  源码存在两个不同的会话入口，未找到同时核实二者及失败返回的断言。 |
| <a id="E-11-06"></a>E-11-06 | 普通首扫 → 完成监听 · 登记来源协调 | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L309](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L309) · [lib/recipe-pipeline/generate/execution/consumers/SourceRefSyncConsumer.ts L97](../../../lib/recipe-pipeline/generate/execution/consumers/SourceRefSyncConsumer.ts#L97) · [lib/recipe-pipeline/generate/execution/consumers/SourceRefSyncConsumer.ts L138](../../../lib/recipe-pipeline/generate/execution/consumers/SourceRefSyncConsumer.ts#L138) | 直接覆盖 [test/unit/SourceRefSyncConsumer.test.ts L116](../../../test/unit/SourceRefSyncConsumer.test.ts#L116) 模拟部分失败的完成事件，确认协调器收到强制核对参数。 |
| <a id="E-11-07"></a>E-11-07 | 普通首扫 → 完成监听 · 登记向量维护 | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L326](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L326) · [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L355](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L355) · [lib/recipe-pipeline/generate/execution/consumers/RecipeVectorGenerationConsumer.ts L28](../../../lib/recipe-pipeline/generate/execution/consumers/RecipeVectorGenerationConsumer.ts#L28) | 间接覆盖 [test/unit/RecipeVectorGenerationConsumer.test.ts L63](../../../test/unit/RecipeVectorGenerationConsumer.test.ts#L63) 断言失败告警仍含原代次，不足以证明所有首扫请求都成功登记了监听。 |
| <a id="E-11-05"></a>E-11-05 | 普通首扫 → 生成任务 · 派发或跳过 | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L336](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L336) · [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L388](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L388) · [lib/recipe-pipeline/generate/execution/TaskManagerDispatch.ts L55](../../../lib/recipe-pipeline/generate/execution/TaskManagerDispatch.ts#L55) | 间接覆盖 [test/unit/GenerateWorkflow.test.ts L117](../../../test/unit/GenerateWorkflow.test.ts#L117) 测试仅检查源码中存在填充开关，未运行两组命令行参数。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 清表失败 · 已经尝试移动知识目录，任务事件表无法清空 | [E-11-01](#E-11-01) → [E-11-02](#E-11-02) | 直接覆盖 · [test/unit/CleanupService.test.ts L134](../../../test/unit/CleanupService.test.ts#L134)。模拟任务事件表删除失败，断言全量重置明确拒绝继续。 |
| 分析为空 · 已完成普通重置，本轮没有目标文件 | [E-11-01](#E-11-01) → [E-11-02](#E-11-02) → [E-11-03](#E-11-03) | 仅源码 · 未找到该条件的专门断言。没有对真实空项目先做破坏性重置再断言结果的用例，执行次序按生产代码核对。 |
| 跳过填充 · 命令没有传 --wait | [E-11-01](#E-11-01) → [E-11-02](#E-11-02) → [E-11-03](#E-11-03) → [E-11-04](#E-11-04) → [E-11-08](#E-11-08) → [E-11-05](#E-11-05) · 跳过维度填充 | 间接覆盖 · [test/unit/GenerateWorkflow.test.ts L117](../../../test/unit/GenerateWorkflow.test.ts#L117)。测试仅检查源码中存在填充开关，未运行两组命令行参数。 |

继续阅读　[全量首扫的文件依赖](../11/file-dependencies.md) · [CLI 与知识生产](../02/README.md) · [项目事实与代码图](../09/README.md) · [知识生产调度](../10/README.md) · [严格生产与公开切换](../22/README.md)
