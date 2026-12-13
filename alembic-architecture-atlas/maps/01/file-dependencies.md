---
{
  "id": "01-files",
  "title": "一个产品，五个仓库的文件依赖",
  "question": "一个产品，五个仓库的文件依赖",
  "diagramId": "F-01",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/injection/ServiceContainer.ts",
    "lib/injection/modules/KnowledgeModule.ts",
    "lib/injection/modules/AgentModule.ts",
    "lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts",
    "scripts/build-dashboard.mjs",
    "bin/daemon-server.ts",
    "lib/http/HttpServer.ts",
    "scripts/check-shared-asset-drift.mjs",
    "config/shared-asset-manifest.json",
    "package.json",
    "bin/cli.ts"
  ],
  "schemaPaths": [
    "config/shared-asset-manifest.json",
    "package.json"
  ],
  "testPaths": [
    "test/unit/KnowledgeModuleFileFirst.test.ts",
    "test/integration/ServiceContainer.test.ts",
    "test/unit/CliAo4.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "总体架构所引路径或导入变化"
  ],
  "sourceFingerprint": "e3e233dce8dc65f503425da40a4f7cae77d849e93974ca686662c397815cfeb4",
  "related": [
    "01"
  ]
}
---

# 一个产品，五个仓库的文件依赖

从 daemon-server.ts 进入本地宿主。HttpServer 和后台入口都能取到服务容器。容器再经 KnowledgeModule、AgentModule 接入两个包。

图中没有插件脚本与 React 源码。它们的交接证据在构建和共享资产校验。选择两个工作区包，比较宿主实际导入的成员。

<!-- diagram -->

## 图中术语

箭头从导入方指向被引用文件。类型仅在编译期生效，动态导入记录可用的加载路径。同向合线可能包含多种引用，点选具体编号后可分别检查。

## 沿导入核对使用位置

对比 [Agent 服务包](#I-4bcbdadd7271)和 [Core 知识包](#I-6fc4d6ff9582)的成员清单。再查 [容器装配](#I-cb1f0e7a487d)处，把包提供的构造器和宿主注册的工厂分开。

## 为什么这里没有插件与前端源文件？

daemon-server.ts 调用 getServiceContainer 与 HttpServer。容器在 initialize 中注册知识和智能体模块。这两个模块向容器借用类型，并将各自公共包的构造器装成服务。

浏览器加载的是构建脚本复制的资源，插件共享内容由另一个脚本核对。两条关系都不能从 HTTP 模块多画一条源码导入边。要追交付物，转到[构建脚本关系](../20/file-dependencies.md)。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-01。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-d461d9224520"></a>I-d461d9224520 | 静态 · ../lib/http/HttpServer.js | [bin/daemon-server.ts L25](../../../bin/daemon-server.ts#L25) | 未覆盖，仅验证导入语法 |
| <a id="I-02971235a246"></a>I-02971235a246 | 静态 · ../lib/injection/ServiceContainer.js | [bin/daemon-server.ts L28](../../../bin/daemon-server.ts#L28) | 未覆盖，仅验证导入语法 |
| <a id="I-b6a083f7d289"></a>I-b6a083f7d289 | 静态 · ../injection/ServiceContainer.js | [lib/http/HttpServer.ts L16](../../../lib/http/HttpServer.ts#L16) | 未覆盖，仅验证导入语法 |
| <a id="I-cb1f0e7a487d"></a>I-cb1f0e7a487d | 静态 · ./modules/AgentModule.js | [lib/injection/ServiceContainer.ts L9](../../../lib/injection/ServiceContainer.ts#L9) | 未覆盖，仅验证导入语法 |
| <a id="I-3a46bcd76251"></a>I-3a46bcd76251 | 静态 · ./modules/KnowledgeModule.js | [lib/injection/ServiceContainer.ts L15](../../../lib/injection/ServiceContainer.ts#L15) | 未覆盖，仅验证导入语法 |
| <a id="I-4bcbdadd7271"></a>I-4bcbdadd7271 | 静态 · @alembic/agent/service | [lib/injection/modules/AgentModule.ts L9](../../../lib/injection/modules/AgentModule.ts#L9) | 未覆盖，仅验证导入语法 |
| <a id="I-3234387dfefb"></a>I-3234387dfefb | 类型 · ../ServiceContainer.js | [lib/injection/modules/AgentModule.ts L28](../../../lib/injection/modules/AgentModule.ts#L28) | 未覆盖，仅验证导入语法 |
| <a id="I-6fc4d6ff9582"></a>I-6fc4d6ff9582 | 混合 · @alembic/core/knowledge | [lib/injection/modules/KnowledgeModule.ts L6](../../../lib/injection/modules/KnowledgeModule.ts#L6) | 未覆盖，仅验证导入语法 |
| <a id="I-f630eef8df63"></a>I-f630eef8df63 | 类型 · ../ServiceContainer.js | [lib/injection/modules/KnowledgeModule.ts L23](../../../lib/injection/modules/KnowledgeModule.ts#L23) | 未覆盖，仅验证导入语法 |

继续阅读　[一个产品，五个仓库](../01/README.md)
