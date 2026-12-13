---
{
  "id": "18",
  "title": "终端工具与沙箱",
  "question": "命令成功退出，能证明它在沙箱里运行吗？",
  "diagramId": "G-18",
  "viewType": "恢复决策",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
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
    "04",
    "13",
    "19"
  ]
}
---

# 命令成功退出，能证明它在沙箱里运行吗？

**命令的退出码和隔离状态要分开读。** 一条命令可以正常返回，工具回执仍可能明确标注本次没有系统沙箱保护。

测试中，执行器替身返回了正常的标准输出和零退出码，同时给出 sandboxed 为假。工具路由仍能返回成功，并在诊断中报告降级。这个夹具验证了信息传递，没有探测这台机器的系统能力。

<!-- diagram -->

## 图中术语

**策略**描述期望施加的限制。**隔离标志**描述执行器本次选择的路径。**降级原因**解释为何返回未隔离结果。三项信息分属不同阶段。

## 正常路径与成功判据

从[终端桥接](#E-18-01)读起。它提交无网络、项目可写的执行意图。执行器还要查看配置、平台可用性和目标程序。走隔离路径时才生成系统策略、执行子进程并解析违规输出。

在工具回执中，先看 exitCode，再看 diagnostics 内的 sandboxed、fallbackUsed 和可选的 degradeReason。宿主桥接没有将执行器内部的违规对象直接带入这组字段。

## 异常与恢复

若收到[降级回执](#E-18-05)，应先核对隔离要求和实际外部影响。测试里使用的原因文本来自替身，生产诊断需以本次返回为准。运行时报错和正常返回未隔离也要分别判断。

通用执行器还支持按域名限制的网络配置。本页的终端桥接请求无网络，正常不会要求启动域名代理。不能从导入了代理模块推断已启用代理。

## 设计取舍与职责边界

系统层测试受平台和可用性约束。桥接单测只确认调用者能看到诊断。若要判断某次实际任务的效果，还需核对本次工具调用记录和文件变化。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-18。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-18-01"></a>E-18-01 | 终端桥接 → 策略构造 · 提交约束 | [lib/tools/ToolContextFactory.ts L47](../../../lib/tools/ToolContextFactory.ts#L47) · [lib/sandbox/SandboxPolicy.ts L178](../../../lib/sandbox/SandboxPolicy.ts#L178) · [lib/sandbox/SandboxPolicy.ts L208](../../../lib/sandbox/SandboxPolicy.ts#L208) · [lib/sandbox/SandboxPolicy.ts L222](../../../lib/sandbox/SandboxPolicy.ts#L222) | 间接覆盖 [test/unit/SandboxPolicy.test.ts L133](../../../test/unit/SandboxPolicy.test.ts#L133) 只验证给定 project-write 时策略包含项目根，不证明工具实际运行环境。 |
| <a id="E-18-02"></a>E-18-02 | 策略构造 → 隔离执行 · 执行条件满足 | [lib/sandbox/SandboxExecutor.ts L45](../../../lib/sandbox/SandboxExecutor.ts#L45) · [lib/sandbox/SandboxExecutor.ts L90](../../../lib/sandbox/SandboxExecutor.ts#L90) | 直接覆盖 [test/integration/SandboxExecution.test.ts L66](../../../test/integration/SandboxExecution.test.ts#L66) macOS 上可用时，集成测试验证文件读取示例的 sandboxed 为真，不代表当前机器实测。 |
| <a id="E-18-03"></a>E-18-03 | 策略构造 → 降级执行 · 未启用或不可用 | [lib/sandbox/SandboxPolicy.ts L102](../../../lib/sandbox/SandboxPolicy.ts#L102) · [lib/sandbox/SandboxExecutor.ts L49](../../../lib/sandbox/SandboxExecutor.ts#L49) · [lib/sandbox/SandboxProbe.ts L71](../../../lib/sandbox/SandboxProbe.ts#L71) · [lib/sandbox/SandboxExecutor.ts L251](../../../lib/sandbox/SandboxExecutor.ts#L251) | 直接覆盖 [test/integration/SandboxExecution.test.ts L171](../../../test/integration/SandboxExecution.test.ts#L171) 集成夹具直接检查关闭模式报告 disabled。平台不可用和嵌套冲突另有判断。 |
| <a id="E-18-04"></a>E-18-04 | 隔离执行 → 工具回执 · 报告实际状态 | [lib/sandbox/SandboxExecutor.ts L108](../../../lib/sandbox/SandboxExecutor.ts#L108) · [lib/tools/ToolContextFactory.ts L75](../../../lib/tools/ToolContextFactory.ts#L75) | 间接覆盖 [test/integration/SandboxExecution.test.ts L125](../../../test/integration/SandboxExecution.test.ts#L125) 检查执行器的隔离标志，没有经过上层工具回执。 |
| <a id="E-18-05"></a>E-18-05 | 降级执行 → 工具回执 · 显式提示降级 | [lib/sandbox/SandboxExecutor.ts L251](../../../lib/sandbox/SandboxExecutor.ts#L251) · [lib/tools/ToolContextFactory.ts L77](../../../lib/tools/ToolContextFactory.ts#L77) | 直接覆盖 [test/unit/ToolContextFactory.test.ts L61](../../../test/unit/ToolContextFactory.test.ts#L61) 注入退出码为零且未隔离的执行结果，检查经工具路由返回的 fallbackUsed 为真。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 诊断为真 · sandboxed 为真 | [E-18-01](#E-18-01) → [E-18-02](#E-18-02) | 直接覆盖 · [test/integration/SandboxExecution.test.ts L66](../../../test/integration/SandboxExecution.test.ts#L66)。macOS 上可用时，集成测试验证文件读取示例的 sandboxed 为真，不代表当前机器实测。 |
| 诊断为假 · 有降级原因 | [E-18-01](#E-18-01) → [E-18-03](#E-18-03) → [E-18-05](#E-18-05) | 直接覆盖 · [test/unit/ToolContextFactory.test.ts L61](../../../test/unit/ToolContextFactory.test.ts#L61)。注入退出码为零且未隔离的执行结果，检查经工具路由返回的 fallbackUsed 为真。 |

继续阅读　[终端工具与沙箱的文件依赖](../18/file-dependencies.md) · [容器与服务生命周期](../04/README.md) · [模型与 Agent 执行](../13/README.md) · [取消、中断与恢复](../19/README.md)
