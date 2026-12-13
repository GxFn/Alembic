---
{
  "id": "overview",
  "title": "项目总览",
  "question": "第一次接手项目，怎样查到团队真正采用的做法？",
  "diagramId": "G-overview",
  "viewType": "总体架构",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "bin/cli.ts",
    "lib/daemon/runtime/ProjectRuntimeControl.ts",
    "lib/http/HttpServer.ts",
    "lib/http/routes/jobs.ts",
    "lib/http/routes/knowledge.ts",
    "lib/injection/modules/KnowledgeModule.ts",
    "lib/injection/modules/KnowledgeRetrievalModule.ts",
    "lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts",
    "lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts",
    "lib/injection/modules/GuardModule.ts"
  ],
  "schemaPaths": [
    "package.json",
    "lib/injection/ServiceMap.ts"
  ],
  "testPaths": [
    "test/unit/CliAo4.test.ts",
    "test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts",
    "test/unit/KnowledgeModuleFileFirst.test.ts",
    "test/unit/GenerateSessionConsumer.test.ts",
    "test/integration/GuardCheck.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "总体架构所引路径或导入变化"
  ],
  "sourceFingerprint": "6768407c1f9ee1454604bb649bd864f67cf79f7f817369743f4093a452d2411f",
  "related": [
    "story",
    "01",
    "02",
    "05"
  ]
}
---

# 第一次接手项目，怎样查到团队真正采用的做法？

要给一个旧项目新增网络请求，你可能先问「要不要设超时」，再问「现有代码怎么写」，最后问「我的改动有没有漏掉」。这三个问题需要不同的证据。

**Alembic 将项目做法整理成能追溯到代码的知识。** 读者可以用终端查询，审核者可以在网页里决定哪些候选值得发布。编码助手通过独立的插件入口消费项目知识。

<!-- diagram -->

## 图中术语

Recipe 是可复用的项目知识，包含适用条件、做法和来源。Candidate 是等待处理的候选。Agent 负责模型和工具执行。Guard 根据具体规则检查代码。

## 先选一个要回答的问题

| 我想知道 | 先看什么 | 足以回答问题的证据 |
|---|---|---|
| 网络封装在哪个模块 | [项目事实](../09/README.md) | 当前范围内的文件、符号和依赖 |
| 团队为什么设置超时 | [条目与来源](../objects/README.md) | 适用条件、例外、可回查的实现 |
| 新同事能否搜到约定 | [搜索](../16/README.md) | 同一项目中返回目标条目编号 |
| 代码检查能否发现遗漏 | [Guard](../17/README.md) | 适用规则在已知输入上命中，改正后不再命中 |

## 看到任务完成，没看到候选

先确认操作来自[终端首扫](#A-59b655bae6b8)还是[网页受理](#A-b14c904f2941)。[对照两种入口](../02/README.md)可以分清终端的等待条件、后台任务的进度与实际的模型提交。

## 什么时候需要发起分析

已有知识可以[直接从终端查询](#E-OVERVIEW-01)。若只找到了旧文件，没有足够的解释，再评估是否需要增量分析。新产生的候选仍要核对代码来源，尤其要检查长连接这类例外。后续章节沿[同一条超时约定](../story/README.md)展开。

## 异常与恢复

网页能打开却找不到知识，先确认项目与数据根。命令显示完成但候选为空，回查维度结果。只有编码助手读不到时，核对插件选中的项目。插件内部如何调用超出主仓库能证明的范围。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-overview。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-OVERVIEW-01"></a>E-OVERVIEW-01 | 命令行 → 本地宿主 · 进入项目 | [bin/cli.ts L93](../../../bin/cli.ts#L93) · [bin/cli.ts L1317](../../../bin/cli.ts#L1317) · [lib/daemon/runtime/ProjectRuntimeControl.ts L261](../../../lib/daemon/runtime/ProjectRuntimeControl.ts#L261) | 间接覆盖 [test/unit/CliAo4.test.ts L22](../../../test/unit/CliAo4.test.ts#L22) 测试只验证 start 命令声明，两个分支的差异来自具体处理函数。 |
| <a id="E-OVERVIEW-02"></a>E-OVERVIEW-02 | 审核网页 → 本地宿主 · 提交请求 | [lib/http/HttpServer.ts L245](../../../lib/http/HttpServer.ts#L245) · [lib/http/routes/jobs.ts L289](../../../lib/http/routes/jobs.ts#L289) · [lib/http/routes/knowledge.ts L331](../../../lib/http/routes/knowledge.ts#L331) | 间接覆盖 [test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts L222](../../../test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts#L222) 单条发布响应有测试。任务队列是另一条接口。 |
| <a id="E-OVERVIEW-03"></a>E-OVERVIEW-03 | 本地宿主 → 知识内核 · 存储与检索 | [lib/injection/modules/KnowledgeModule.ts L35](../../../lib/injection/modules/KnowledgeModule.ts#L35) · [lib/injection/modules/KnowledgeRetrievalModule.ts L23](../../../lib/injection/modules/KnowledgeRetrievalModule.ts#L23) | 直接覆盖 [test/unit/KnowledgeModuleFileFirst.test.ts L68](../../../test/unit/KnowledgeModuleFileFirst.test.ts#L68) 集成夹具在更新、同步后按同一编号读回正文。 |
| <a id="E-OVERVIEW-04"></a>E-OVERVIEW-04 | 本地宿主 → 分析引擎 · 准备并运行 | [lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts L26](../../../lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts#L26) · [lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts L330](../../../lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts#L330) | 间接覆盖 [test/unit/GenerateSessionConsumer.test.ts L58](../../../test/unit/GenerateSessionConsumer.test.ts#L58) 返回结果的缺失维度有断言，没有实际调用外部模型。 |
| <a id="E-OVERVIEW-05"></a>E-OVERVIEW-05 | 本地宿主 → 规范检查 · 检查代码 | [bin/cli.ts L1367](../../../bin/cli.ts#L1367) · [lib/injection/modules/GuardModule.ts L45](../../../lib/injection/modules/GuardModule.ts#L45) | 间接覆盖 [test/integration/GuardCheck.test.ts L156](../../../test/integration/GuardCheck.test.ts#L156) 直接检查 JavaScript 夹具能命中指定内置规则。未执行终端文件读取。 |

### 声明与处理函数

| 入口编号 | 命令或路由 | 声明 | 处理函数 |
|---|---|---|---|
| <a id="A-59b655bae6b8"></a>A-59b655bae6b8 | CLI · alembic coldstart | [bin/cli.ts L735](../../../bin/cli.ts#L735) | [bin/cli.ts L745](../../../bin/cli.ts#L745) |
| <a id="A-b14c904f2941"></a>A-b14c904f2941 | POST · /api/v1/jobs/bootstrap | [lib/http/routes/jobs.ts L289](../../../lib/http/routes/jobs.ts#L289) | [lib/http/routes/jobs.ts L289](../../../lib/http/routes/jobs.ts#L289) |

继续阅读　[业务主线](../story/README.md) · [一个产品，五个仓库](../01/README.md) · [CLI 与知识生产](../02/README.md) · [工作空间与 Ghost](../05/README.md)
