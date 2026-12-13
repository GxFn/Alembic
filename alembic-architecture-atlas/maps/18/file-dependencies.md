---
{
  "id": "18-files",
  "title": "终端工具与沙箱的文件依赖",
  "question": "终端工具与沙箱的文件依赖",
  "diagramId": "F-18",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/tools/ToolContextFactory.ts",
    "lib/sandbox/SandboxPolicy.ts",
    "lib/sandbox/SandboxExecutor.ts",
    "lib/sandbox/SandboxProbe.ts",
    "lib/sandbox/SandboxNetworkProxy.ts",
    "lib/sandbox/SandboxEnvironment.ts",
    "lib/sandbox/SeatbeltProfileBuilder.ts"
  ],
  "schemaPaths": [
    "lib/sandbox/SandboxPolicy.ts",
    "lib/sandbox/SandboxExecutor.ts"
  ],
  "testPaths": [
    "test/unit/SandboxPolicy.test.ts",
    "test/integration/SandboxExecution.test.ts",
    "test/unit/ToolContextFactory.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "恢复决策所引路径或导入变化"
  ],
  "sourceFingerprint": "081f6a60c3c852048d7141d1ccc9988548602481c8e90b05a65c74d8edeab68e",
  "related": [
    "18"
  ]
}
---

# 终端工具与沙箱的文件依赖

**先查谁构造策略，再查谁执行。** ToolContextFactory.ts 延迟加载策略和执行器，后者再引用平台探测、环境整理与系统策略生成模块。

追查一条未隔离告警时，先从终端桥接返回的位置找诊断，再沿执行器的分支寻找原因。

<!-- diagram -->

## 图中术语

动态导入表示需要时加载。类型导入只约束数据结构。执行器接收的是已经构造的策略。

## 沿导入核对使用位置

终端桥接分别加载[策略构造器](#I-ec03eb124a53)和[执行器](#I-9310121fd2d6)。前者表达请求的限制，后者返回本次实际的隔离诊断。

点选 ToolContextFactory.ts，分别查看 buildSandboxProfile 与 sandboxExec 的实际使用位置。再从 SandboxExecutor.ts 追到 SandboxProbe.ts 了解平台判断的归属。

## 终端调用为什么还要看策略生成器？

同一处桥接先取策略构造器，再把配置和命令交给执行器。执行器还使用平台探测和环境处理模块。选中 SandboxExecutor.ts，对照哪些绑定创建配置，哪些负责实际运行。

网络代理是通用执行器可用的一种依赖，是否启用取决于本次配置。桥接回传 sandboxed 与 fallbackUsed 等诊断，判断隔离强度应当看实际结果。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-18。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-54300137096a"></a>I-54300137096a | 类型 · ./SandboxPolicy.js | [lib/sandbox/SandboxEnvironment.ts L1](../../../lib/sandbox/SandboxEnvironment.ts#L1) | 未覆盖，仅验证导入语法 |
| <a id="I-ead90fd49084"></a>I-ead90fd49084 | 静态 · ./SandboxEnvironment.js | [lib/sandbox/SandboxExecutor.ts L6](../../../lib/sandbox/SandboxExecutor.ts#L6) | 未覆盖，仅验证导入语法 |
| <a id="I-ce28ba49ac98"></a>I-ce28ba49ac98 | 混合 · ./SandboxNetworkProxy.js | [lib/sandbox/SandboxExecutor.ts L7](../../../lib/sandbox/SandboxExecutor.ts#L7) | 未覆盖，仅验证导入语法 |
| <a id="I-873fc0179978"></a>I-873fc0179978 | 类型 · ./SandboxPolicy.js | [lib/sandbox/SandboxExecutor.ts L8](../../../lib/sandbox/SandboxExecutor.ts#L8) | 未覆盖，仅验证导入语法 |
| <a id="I-54b48dcbd4f4"></a>I-54b48dcbd4f4 | 静态 · ./SandboxProbe.js | [lib/sandbox/SandboxExecutor.ts L9](../../../lib/sandbox/SandboxExecutor.ts#L9) | 未覆盖，仅验证导入语法 |
| <a id="I-ee9f87130e45"></a>I-ee9f87130e45 | 静态 · ./SeatbeltProfileBuilder.js | [lib/sandbox/SandboxExecutor.ts L15](../../../lib/sandbox/SandboxExecutor.ts#L15) | 未覆盖，仅验证导入语法 |
| <a id="I-b2a3b49cd0c9"></a>I-b2a3b49cd0c9 | 类型 · ./SandboxPolicy.js | [lib/sandbox/SeatbeltProfileBuilder.ts L1](../../../lib/sandbox/SeatbeltProfileBuilder.ts#L1) | 未覆盖，仅验证导入语法 |
| <a id="I-9310121fd2d6"></a>I-9310121fd2d6 | 动态 · #sandbox/SandboxExecutor.js · exec | [lib/tools/ToolContextFactory.ts L47](../../../lib/tools/ToolContextFactory.ts#L47) | 未覆盖，仅验证导入语法 |
| <a id="I-ec03eb124a53"></a>I-ec03eb124a53 | 动态 · #sandbox/SandboxPolicy.js · exec | [lib/tools/ToolContextFactory.ts L48](../../../lib/tools/ToolContextFactory.ts#L48) | 未覆盖，仅验证导入语法 |

继续阅读　[终端工具与沙箱](../18/README.md)
