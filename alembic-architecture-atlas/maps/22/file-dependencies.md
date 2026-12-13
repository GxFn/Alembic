---
{
  "id": "22-files",
  "title": "严格生产与公开切换的文件依赖",
  "question": "谁有权更新外部正在读取的版本？",
  "diagramId": "F-22",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts",
    "lib/recipe-pipeline/generate/strict/StrictPrivateCorpusRuntime.ts",
    "lib/recipe-pipeline/generate/strict/StrictProductionJournal.ts",
    "lib/shared/knowledge-write-receipt.ts",
    "lib/recipe-pipeline/generate/strict/PublicRouteCas.ts",
    "lib/recipe-pipeline/generate/ColdStartWorkflow.ts",
    "lib/recipe-pipeline/generate/strict/StrictAuthorization.ts",
    "lib/recipe-pipeline/generate/strict/StrictProductionContracts.ts"
  ],
  "schemaPaths": [
    "lib/recipe-pipeline/generate/strict/StrictProductionContracts.ts",
    "lib/recipe-pipeline/generate/strict/StrictProductionJournal.ts"
  ],
  "testPaths": [
    "test/integration/StrictRecipePipelineFacade.integration.test.ts",
    "test/unit/StrictResetAndPublicCas.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "生命周期所引路径或导入变化"
  ],
  "sourceFingerprint": "09494a37690de2678c9eab52f820960e766beb0a33151c56b5d3211d6a28c4eb",
  "related": [
    "22"
  ]
}
---

# 谁有权更新外部正在读取的版本？

从 StrictColdStartOrchestrator.ts 进入，先分清私有语料写入、阶段日志和公开路由三种文件职责。

若恢复时发现私有条目已激活，先定位 StrictPrivateCorpusRuntime.ts 的发布检查，再定位 PublicRouteCas.ts 的锁内比较，两处产生不同的回执。

<!-- diagram -->

## 图中术语

严格生产日志记录进度，检查点保存核验材料，公开路由选择对外版本。导入同一份合同不代表共享一个写入位置。

## 沿导入核对使用位置

先从[严格首扫分派](#I-3016b0493f5e)找到编排器，再对比[读取恢复位置](#I-7c940ec9b12a)和[提交公开路由](#I-39b5129a309e)的引用。前者帮助判定进度，后者才改变对外读取的版本。

选择 PublicRouteCas.ts 查看 commitPreparedPublicRoute 的使用行。再查 StrictProductionJournal.ts 的上游，比较日志状态与实际文件写入的顺序。

## 准备好的内容在哪里变为公开版本？

编排器分别用到授权、检查点、私有内容与公开路由模块。StrictPrivateCorpusRuntime 处理条目，PublicRouteCas 才比较指针并尝试替换。

阶段日志和磁盘中的当前路由都参与恢复判断。如果缺发布回执，程序不能走到公开准备。此时应查回执与日志，不能把私有内容的引用画成公开发布成功。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-22。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-3016b0493f5e"></a>I-3016b0493f5e | 静态 · ./strict/StrictColdStartOrchestrator.js | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L89](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L89) | 未覆盖，仅验证导入语法 |
| <a id="I-4d191507e764"></a>I-4d191507e764 | 类型 · ./strict/StrictProductionContracts.js | [lib/recipe-pipeline/generate/ColdStartWorkflow.ts L90](../../../lib/recipe-pipeline/generate/ColdStartWorkflow.ts#L90) | 未覆盖，仅验证导入语法 |
| <a id="I-d9ca39dba1d3"></a>I-d9ca39dba1d3 | 类型 · ./StrictProductionContracts.js | [lib/recipe-pipeline/generate/strict/StrictAuthorization.ts L15](../../../lib/recipe-pipeline/generate/strict/StrictAuthorization.ts#L15) | 未覆盖，仅验证导入语法 |
| <a id="I-39b5129a309e"></a>I-39b5129a309e | 静态 · ./PublicRouteCas.js | [lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts L34](../../../lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts#L34) | 未覆盖，仅验证导入语法 |
| <a id="I-535ad622cf98"></a>I-535ad622cf98 | 静态 · ./StrictAuthorization.js | [lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts L39](../../../lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts#L39) | 未覆盖，仅验证导入语法 |
| <a id="I-3244bfd51194"></a>I-3244bfd51194 | 静态 · ./StrictPrivateCorpusRuntime.js | [lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts L67](../../../lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts#L67) | 未覆盖，仅验证导入语法 |
| <a id="I-18e721a42167"></a>I-18e721a42167 | 类型 · ./StrictProductionContracts.js | [lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts L71](../../../lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts#L71) | 未覆盖，仅验证导入语法 |
| <a id="I-7c940ec9b12a"></a>I-7c940ec9b12a | 静态 · ./StrictProductionJournal.js | [lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts L72](../../../lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts#L72) | 未覆盖，仅验证导入语法 |
| <a id="I-49c78f955058"></a>I-49c78f955058 | 类型 · ./StrictProductionJournal.js | [lib/recipe-pipeline/generate/strict/StrictPrivateCorpusRuntime.ts L84](../../../lib/recipe-pipeline/generate/strict/StrictPrivateCorpusRuntime.ts#L84) | 未覆盖，仅验证导入语法 |

继续阅读　[严格生产与公开切换](../22/README.md)
