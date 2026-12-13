---
{
  "id": "01",
  "title": "一个产品，五个仓库",
  "question": "改一条规则、一个页面或一项模型能力，要去哪个仓库？",
  "diagramId": "G-01",
  "viewType": "总体架构",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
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
    "02",
    "07",
    "13",
    "20"
  ]
}
---

# 改一条规则、一个页面或一项模型能力，要去哪个仓库？

在网页上搜到一条网络规范，只能说明这次请求所用的知识库返回了它。要判断编码助手能否看到同一条规范，先比对项目和数据位置，再找对应入口。

**本地 Alembic 组装 CLI、后台进程、HTTP 服务、工具和数据访问。** 前端、共享内核、智能体引擎、插件各有独立的代码归属。下图把部署时的交接和开发时的资产检查分开。

<!-- diagram -->

## 图中术语

宿主持有运行资源。公共包提供其他仓库可调用的函数和类型。前端产物是浏览器加载的已编译文件。插件让编码助手调用工具，使用单独的交付链。

## 从一个现象找到负责人

| 现象 | 主仓先核对 | 继续追踪的边界 |
|---|---|---|
| 终端找不到命令 | [编译入口](#E-01-05)、安装指向 | Alembic 的 CLI 与开发链接 |
| 规则没被检查 | 规则启用状态、语言和 GuardModule 注入 | AlembicCore 的检查接口 |
| 模型没有得到工具 | [工具路由与会话输入](#E-01-02) | AlembicAgent 的运行接口 |
| API 正常但网页不可用 | [静态入口是否挂载](#E-01-03)、构建来源 | AlembicDashboard 的前端源码 |
| 编码助手缺少工具 | 宿主类型、项目身份和插件版本 | AlembicPlugin 的 MCP 集成 |

## 异常与恢复

没有网页入口时先核对主仓所托管的文件和来源版本。若只缺插件侧能力，查看插件自己的工具面。共享资产检查在兄弟目录缺席时会跳过，不能用该检查的退出码判断安装是否成功。

## 哪条线最容易读错

主仓通过公开包取得 Core 与 Agent，构建时接收网页产物。图中[插件分支](#E-01-04)来自文件比较脚本。它没有提供一条从插件直达主仓内存对象的网络调用证据。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-01。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-01-01"></a>E-01-01 | Alembic 宿主 → AlembicCore · 接入知识服务 | [lib/injection/ServiceContainer.ts L126](../../../lib/injection/ServiceContainer.ts#L126) · [lib/injection/modules/KnowledgeModule.ts L35](../../../lib/injection/modules/KnowledgeModule.ts#L35) | 间接覆盖 [test/unit/KnowledgeModuleFileFirst.test.ts L68](../../../test/unit/KnowledgeModuleFileFirst.test.ts#L68) 真实注册的服务能更新正文并经同步回读，未逐项验证每个构造参数。 |
| <a id="E-01-02"></a>E-01-02 | Alembic 宿主 → AlembicAgent · 提供执行环境 | [lib/injection/modules/AgentModule.ts L8](../../../lib/injection/modules/AgentModule.ts#L8) · [lib/injection/modules/AgentModule.ts L53](../../../lib/injection/modules/AgentModule.ts#L53) · [lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts L338](../../../lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts#L338) · [lib/injection/modules/AgentModule.ts L126](../../../lib/injection/modules/AgentModule.ts#L126) | 间接覆盖 [test/integration/ServiceContainer.test.ts L144](../../../test/integration/ServiceContainer.test.ts#L144) 容器测试只证明工具目录具备查询接口，不能证明模型执行已成功。 |
| <a id="E-01-03"></a>E-01-03 | Alembic 宿主 → Dashboard 产物 · 托管网页 | [scripts/build-dashboard.mjs L50](../../../scripts/build-dashboard.mjs#L50) · [bin/daemon-server.ts L380](../../../bin/daemon-server.ts#L380) · [lib/http/HttpServer.ts L615](../../../lib/http/HttpServer.ts#L615) | 未覆盖  此处未核实前端组件或浏览器加载产物的测试。 |
| <a id="E-01-04"></a>E-01-04 | 共享资产检查 → AlembicPlugin · 对照共享内容 | [scripts/check-shared-asset-drift.mjs L421](../../../scripts/check-shared-asset-drift.mjs#L421) · [config/shared-asset-manifest.json L4](../../../config/shared-asset-manifest.json#L4) | 未覆盖  旧 HTTP 桥接路由的缺席断言与共享资产检查无关，本边只依据清单和脚本。 |
| <a id="E-01-05"></a>E-01-05 | 终端命令 → Alembic 宿主 · 分派命令 | [package.json L107](../../../package.json#L107) · [bin/cli.ts L93](../../../bin/cli.ts#L93) | 直接覆盖 [test/unit/CliAo4.test.ts L12](../../../test/unit/CliAo4.test.ts#L12) 直接比对包中的命令名与编译入口。这是入口合同检查，不涉及实际启动。 |
| <a id="E-01-06"></a>E-01-06 | Alembic 宿主 → 共享资产检查 · 提供共享资产 | [package.json L97](../../../package.json#L97) · [scripts/check-shared-asset-drift.mjs L426](../../../scripts/check-shared-asset-drift.mjs#L426) | 未覆盖  检查命令和脚本仅作静态核对，未触发外仓校验。 |

继续阅读　[一个产品，五个仓库的文件依赖](../01/file-dependencies.md) · [CLI 与知识生产](../02/README.md) · [HTTP 与网页托管](../07/README.md) · [模型与 Agent 执行](../13/README.md) · [构建、安装与五仓合同](../20/README.md)
