---
{
  "id": "05-files",
  "title": "工作空间与 Ghost 的文件依赖",
  "question": "工作空间与 Ghost 的文件依赖",
  "diagramId": "F-05",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/project-scope/ProjectScopeRegistry.ts",
    "lib/cli/SetupService.ts",
    "lib/Bootstrap.ts",
    "lib/project-scope/ProjectScopeAnalysis.ts",
    "lib/injection/modules/AgentModule.ts",
    "bin/cli.ts"
  ],
  "schemaPaths": [
    "config/default.json",
    "lib/project-scope/ProjectScopeRegistry.ts"
  ],
  "testPaths": [
    "test/unit/ProjectScopeRegistry.test.ts",
    "test/unit/SetupService.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "数据流所引路径或导入变化"
  ],
  "sourceFingerprint": "79c7fedd6257e4961a1c83b27bd248b2e70c6cc368527cf8188c7fbbd53036db",
  "related": [
    "05"
  ]
}
---

# 工作空间与 Ghost 的文件依赖

普通 setup 和服务启动都要找到数据根。对照 SetupService.ts、Bootstrap.ts 与 ProjectScopeRegistry.ts 的导入，找到共同依赖的 workspace 包。

cli.ts 还直接取用默认目录名称。遇到路径问题先点具体成员，区分目录约定与实际登记解析。

<!-- diagram -->

## 图中术语

箭头从导入方指向被引用文件。类型仅在编译期生效，动态导入记录可用的加载路径。同向合线可能包含多种引用，点选具体编号后可分别检查。

## 沿导入核对使用位置

[setup 入口](#I-f96d19f57a86)负责初始化。[解析已有范围](#I-33d8186892e1)和[生成索引选项](#I-5173c4d66e43)发生在不同文件。沿用成员目录时，应核对两处取得的范围标识与数据根。

## 目录解析和索引入口共用了什么？

SetupService 的构造器先查 resolveAlembicWorkspace，命中项目范围就采用解析器给出的路径。Bootstrap 则从路径守卫取得项目根再解析。相同函数的两个调用现场解释了初始化与后续启动如何对齐。

分析阶段优先读取容器已有的工作空间解析器。ProjectScopeAnalysis.ts 中的直接引用只在需要重新解析时使用。追查索引范围时，要对照 controlRoot 和实际传入的成员描述，不能按文件图猜测扫描了整个父目录。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-05。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-525239790153"></a>I-525239790153 | 静态 · @alembic/core/workspace | [bin/cli.ts L36](../../../bin/cli.ts#L36) | 未覆盖，仅验证导入语法 |
| <a id="I-c1ac4eed6758"></a>I-c1ac4eed6758 | 静态 · ../lib/project-scope/ProjectScopeRegistry.js | [bin/cli.ts L45](../../../bin/cli.ts#L45) | 未覆盖，仅验证导入语法 |
| <a id="I-f96d19f57a86"></a>I-f96d19f57a86 | 动态 · ../lib/cli/SetupService.js · alembic setup | [bin/cli.ts L138](../../../bin/cli.ts#L138) | 未覆盖，仅验证导入语法 |
| <a id="I-d313d3c474e3"></a>I-d313d3c474e3 | 动态 · ../lib/project-scope/ProjectScopeRegistry.js · alembic project-scope add <folder> | [bin/cli.ts L566](../../../bin/cli.ts#L566) | 未覆盖，仅验证导入语法 |
| <a id="I-9249e8c77121"></a>I-9249e8c77121 | 动态 · ../lib/project-scope/ProjectScopeRegistry.js · alembic project-scope list | [bin/cli.ts L590](../../../bin/cli.ts#L590) | 未覆盖，仅验证导入语法 |
| <a id="I-4f1d1633f4ad"></a>I-4f1d1633f4ad | 动态 · ../lib/project-scope/ProjectScopeRegistry.js · alembic project-scope resolve [folder] | [bin/cli.ts L613](../../../bin/cli.ts#L613) | 未覆盖，仅验证导入语法 |
| <a id="I-c77a85939e44"></a>I-c77a85939e44 | 动态 · @alembic/core/workspace · alembic remote <url> | [bin/cli.ts L649](../../../bin/cli.ts#L649) | 未覆盖，仅验证导入语法 |
| <a id="I-e3297f42efea"></a>I-e3297f42efea | 动态 · ../lib/Bootstrap.js · initBootstrap | [bin/cli.ts L2157](../../../bin/cli.ts#L2157) | 未覆盖，仅验证导入语法 |
| <a id="I-98b0e1b937cb"></a>I-98b0e1b937cb | 动态 · ../lib/Bootstrap.js · initContainer | [bin/cli.ts L2178](../../../bin/cli.ts#L2178) | 未覆盖，仅验证导入语法 |
| <a id="I-5bb027128fbf"></a>I-5bb027128fbf | 动态 · @alembic/core/workspace · alembic ghost | [bin/cli.ts L2789](../../../bin/cli.ts#L2789) | 未覆盖，仅验证导入语法 |
| <a id="I-af8cf96eda08"></a>I-af8cf96eda08 | 静态 · @alembic/core/workspace | [lib/Bootstrap.ts L7](../../../lib/Bootstrap.ts#L7) | 未覆盖，仅验证导入语法 |
| <a id="I-fe648bc93148"></a>I-fe648bc93148 | 静态 · ./project-scope/ProjectScopeRegistry.js | [lib/Bootstrap.ts L12](../../../lib/Bootstrap.ts#L12) | 未覆盖，仅验证导入语法 |
| <a id="I-8ce1c51b72ed"></a>I-8ce1c51b72ed | 混合 · @alembic/core/workspace | [lib/cli/SetupService.ts L57](../../../lib/cli/SetupService.ts#L57) | 未覆盖，仅验证导入语法 |
| <a id="I-33d8186892e1"></a>I-33d8186892e1 | 静态 · ../project-scope/ProjectScopeRegistry.js | [lib/cli/SetupService.ts L66](../../../lib/cli/SetupService.ts#L66) | 未覆盖，仅验证导入语法 |
| <a id="I-c1a22f2844ba"></a>I-c1a22f2844ba | 动态 · ../Bootstrap.js · stepDatabase | [lib/cli/SetupService.ts L573](../../../lib/cli/SetupService.ts#L573) | 未覆盖，仅验证导入语法 |
| <a id="I-6db20cc83908"></a>I-6db20cc83908 | 静态 · @alembic/core/workspace | [lib/project-scope/ProjectScopeAnalysis.ts L9](../../../lib/project-scope/ProjectScopeAnalysis.ts#L9) | 未覆盖，仅验证导入语法 |
| <a id="I-5173c4d66e43"></a>I-5173c4d66e43 | 静态 · ./ProjectScopeRegistry.js | [lib/project-scope/ProjectScopeAnalysis.ts L10](../../../lib/project-scope/ProjectScopeAnalysis.ts#L10) | 未覆盖，仅验证导入语法 |
| <a id="I-5ef3b7aa021c"></a>I-5ef3b7aa021c | 静态 · @alembic/core/workspace | [lib/project-scope/ProjectScopeRegistry.ts L29](../../../lib/project-scope/ProjectScopeRegistry.ts#L29) | 未覆盖，仅验证导入语法 |

继续阅读　[工作空间与 Ghost](../05/README.md)
