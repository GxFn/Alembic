---
{
  "id": "j2",
  "title": "从终端选择扫描方式",
  "question": "只改了网络客户端，怎么判断终端实际做了什么？",
  "diagramId": "G-j2",
  "viewType": "恢复决策",
  "truthKind": "教学推演 · 生产路径与夹具分列",
  "reviewDepth": "关键路径与分支逐条复核",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "bin/cli.ts",
    "lib/recipe-pipeline/generate/ColdStartWorkflow.ts",
    "lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts",
    "lib/project-facts/ProjectContextPresenters.ts"
  ],
  "schemaPaths": [
    "lib/recipe-pipeline/generate/incremental/RescanMiningPlanArgs.ts"
  ],
  "testPaths": [
    "test/unit/CleanupService.test.ts",
    "test/unit/KnowledgeRescanIntent.test.ts",
    "test/unit/GenerateWorkflow.test.ts",
    "test/unit/KnowledgeRescanPlan.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "恢复决策所引路径或导入变化"
  ],
  "sourceFingerprint": "9f73aa1b8cb735505b3780c193595d3ed25f44c9c25eae838dca242cc2ff5fc9",
  "related": [
    "02",
    "11",
    "12",
    "19"
  ]
}
---

# 只改了网络客户端，怎么判断终端实际做了什么？

**先看入口，再看每个选项是否传到工作流。** 想保留已审核知识时优先评估重扫。任何一次重扫都要先核对数据根和已有资料，不能当作无副作用的预览。

开发者给原文件里的请求加上超时，运行记录显示 filling，终端却已退出。沿本图分别核对准备步骤、填充条件和报告字段。这是源码推演，没有操作真实项目。

<!-- diagram -->

## 图中术语

**full** 与 **incremental** 是生成工作流的分派模式。**skipAsyncFill** 控制后续维度填充。**asyncFill** 是返回报告中的展示字段，计算方式和派发条件并不完全相同。

## 正常路径与成功判据

**已有知识时。** CLI 给 rescan 传入原因、维度、强制标志和是否跳过填充，分派模式一直是 incremental。默认意图走常规清理，`--force` 选择强制重扫策略。两者都可能清理未审候选和派生目录。

**读等待条件。** `--wait` 让普通维度具备派发的必要条件之一。rescan 还要有非空执行集合，CLI 轮询另看 result.asyncFill。轮询把已完成和已失败都计入已结束数。查看具体失败记录后，再核对实际候选。

**需要重建时。** 普通 coldstart 进入 full，先请求全量重置，随后才决定是否派发。它的 CLI 等待条件还要求报告中存在生成会话，和重扫读取的字段不同。

| CLI 入口 | 派发所需条件之一 | 进入轮询还要满足 |
|---|---|---|
| 普通 coldstart | 允许维度填充 | [wait 与生成会话都存在](#E-J2-01) |
| 普通 rescan | 有可执行维度且允许填充 | [wait 与 asyncFill 均为真](#E-J2-04) |

## 异常与恢复

[报告写着 filling](#E-J2-05)，仍可能没有派发普通维度。报告根据执行集合、受控生产请求和内联结果推算，没有读取 CLI 传入的跳过开关。另一个容易遗漏的细节是，跳过维度填充并未关闭更早的演化审计。

[参数声明与实参](#E-J2-06)也要分开看。重扫命令声明了 `--max-files`，但这段 CLI 调用没有转发 opts.maxFiles。不能据命令行上写了一个数字，就断定本轮按那个数字限制文件。

## 设计取舍与职责边界

本页只追踪终端调用。在后台任务中，参数会经专门的构造函数整理，深挖轮次还会显式要求等待内联结果。不要用 CLI 的等待逻辑解释所有后台工作。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-j2。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-J2-01"></a>E-J2-01 | 终端扫描 → 普通首扫 · 全量重建 | [bin/cli.ts L757](../../../bin/cli.ts#L757) · [bin/cli.ts L840](../../../bin/cli.ts#L840) · [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L156](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L156) | 间接覆盖 [test/unit/CleanupService.test.ts L55](../../../test/unit/CleanupService.test.ts#L55) 断言清理服务执行表删除，未调用真实 CLI。 |
| <a id="E-J2-02"></a>E-J2-02 | 终端扫描 → 增量入口 · 普通或强制 | [bin/cli.ts L942](../../../bin/cli.ts#L942) · [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L215](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L215) · [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L235](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L235) | 直接覆盖 [test/unit/KnowledgeRescanIntent.test.ts L32](../../../test/unit/KnowledgeRescanIntent.test.ts#L32) 强制选项传给意图构造器时，明确断言返回 force-rescan。具体 CLI 参数依据源码。 |
| <a id="E-J2-03"></a>E-J2-03 | 增量入口 → 跳过维度填充 · 未带等待参数 | [bin/cli.ts L948](../../../bin/cli.ts#L948) · [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L428](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L428) · [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L772](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L772) | 间接覆盖 [test/unit/GenerateWorkflow.test.ts L117](../../../test/unit/GenerateWorkflow.test.ts#L117) 源码测试只检查 skipAsyncFill 字样，未跑两组真实参数。 |
| <a id="E-J2-04"></a>E-J2-04 | 增量入口 → 允许派发 · 带等待参数 | [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L772](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L772) · [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L822](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L822) · [bin/cli.ts L994](../../../bin/cli.ts#L994) | 间接覆盖 [test/unit/KnowledgeRescanPlan.test.ts L102](../../../test/unit/KnowledgeRescanPlan.test.ts#L102) 断言计划中的执行维度，未观察真实 CLI 等待。 |
| <a id="E-J2-05"></a>E-J2-05 | 增量入口 → 状态报告 · 核对展示字段 | [lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts L903](../../../lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts#L903) · [lib/project-facts/ProjectContextPresenters.ts L89](../../../lib/project-facts/ProjectContextPresenters.ts#L89) · [lib/project-facts/ProjectContextPresenters.ts L128](../../../lib/project-facts/ProjectContextPresenters.ts#L128) | 未覆盖  这是入口、分派与返回逻辑组合的静态推论，未在真实项目复现。 |
| <a id="E-J2-06"></a>E-J2-06 | 终端扫描 → 参数核对 · 检查文件上限 | [bin/cli.ts L925](../../../bin/cli.ts#L925) · [bin/cli.ts L948](../../../bin/cli.ts#L948) | 未覆盖  按生产参数逐项比较，未找到覆盖重扫文件上限透传的 CLI 断言。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 缺少等待参数 · CLI 跳过维度填充，仍有待执行维度 | [E-J2-02](#E-J2-02) → [E-J2-03](#E-J2-03) → [E-J2-05](#E-J2-05) | 仅源码 · 未找到该条件的专门断言。这是入口、分派与返回逻辑组合的静态推论，未在真实项目复现。 |
| 有等待参数 · 计划中有执行维度，报告 asyncFill 为真 | [E-J2-02](#E-J2-02) → [E-J2-04](#E-J2-04) | 间接覆盖 · [test/unit/KnowledgeRescanPlan.test.ts L102](../../../test/unit/KnowledgeRescanPlan.test.ts#L102)。断言计划中的执行维度，未观察真实 CLI 等待。 |
| 执行集合为空 · 普通重扫未安排维度任务 | [E-J2-02](#E-J2-02) → [E-J2-05](#E-J2-05) | 仅源码 · 未找到该条件的专门断言。执行集合为空时，展示函数的 asyncFill 条件不成立。 |

继续阅读　[CLI 与知识生产](../02/README.md) · [全量首扫](../11/README.md) · [增量重扫与演化](../12/README.md) · [取消、中断与恢复](../19/README.md)
