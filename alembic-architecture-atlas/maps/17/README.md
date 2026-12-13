---
{
  "id": "17",
  "title": "Guard 与规则反馈",
  "question": "搜索能找到规范，为什么 Guard 没报违规？",
  "diagramId": "G-17",
  "viewType": "函数调用",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/shared/schemas/http-requests.ts",
    "lib/http/routes/guardRules.ts",
    "lib/http/middleware/gatewayMiddleware.ts",
    "lib/http/HttpServer.ts",
    "lib/governance/gateway/GatewayActionRegistry.ts",
    "lib/injection/modules/GuardModule.ts",
    "lib/governance/gateway/Gateway.ts",
    "lib/http/routes/guard.ts",
    "lib/injection/ServiceContainer.ts"
  ],
  "schemaPaths": [
    "lib/shared/schemas/http-requests.ts",
    "lib/injection/modules/GuardModule.ts"
  ],
  "testPaths": [
    "test/integration/ZodSchemas.test.ts",
    "test/unit/GuardModuleFileFirst.test.ts",
    "test/integration/TaskGuardApi.test.ts",
    "test/integration/GuardServiceFlow.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "函数调用所引路径或导入变化"
  ],
  "sourceFingerprint": "349b47ca6cc5058f48007480601612a4ca5e1f444770ee9fb8ac4a198b595ee7",
  "related": [
    "14",
    "16",
    "18"
  ]
}
---

# 搜索能找到规范，为什么 Guard 没报违规？

**要证明规则生效，先找到规则编号，再检查本次 `violations` 中有没有这个编号。** 检索能找到一条超时建议，只说明它可以被读到。

假设团队希望对缺少超时设置的网络请求提出警告。除了审核建议正文，还要决定什么代码算违规、哪些语言适用、怎样排除长连接。图中把规则管理和代码检查分开，避免把「创建」误读成「自动检查」。

<!-- diagram -->

## 图中术语

**pattern** 是交给规则服务的匹配条件。**ruleId** 用于识别命中的规则。**fixedViolations** 是路由尝试与历史记录比对后得到的修复线索。下文路径都相对于 `/api/v1`。

## 正常路径与成功判据

**先核对规则。** [创建接口](#E-17-01)需要非空 pattern，并至少有 name 或 ruleId 之一。可选的 sourceRecipeId 被转发给创建动作。是否已作为来源保存，还要以实际条目回读为准。创建经过网关动作，[启用和停用](#E-17-05)则先检查确认标志，直接调用规则服务。服务注册时注入了文件写入器，规则状态可以在同步后回查。

**再选检查入口。**

- `POST /rules/check` 接受非空 `code`、可选的语言与规则编号列表。它把这些参数交给[规则服务](#E-17-08)。只看路由无法证明过滤已生效，验收时仍要核对实际返回的违规编号。
- `POST /guard/file` 要求 `filePath`。可一并传入非空 `content` 检查编辑器里的版本。省略内容或传空字符串时，路由会[回读磁盘](#E-17-06)。它按语言调用检查引擎，返回本次违规、汇总和修复线索。
- 受控测试使用字符串 BAD 和 TypeScript 规则。创建并同步后出现对应编号，停用并同步后不再出现，重新启用后恢复。完整的前后对照见[消费验收](../21/README.md)。

## 异常与恢复

文件检查在读取失败时返回 400。确认输入文件、语言、代码版本和目标规则状态后，再查项目配置。默认配置与项目配置的 `disabledRules` 会合并去重，项目配置为空并不能清除默认禁用项。

文件路由还会[尝试补充项目增强规则](#E-17-07)。取得容器引擎失败时可用数据库构造一个实例。增强规则注入出错不会阻止引擎返回。收到违规数组无法证明所有增强包都已加载。

## 设计取舍与职责边界

文件检查先尝试[对照历史](#E-17-04)，再尝试记录本次结果。两步失败都不会让本次检查失败。即使 `fixedViolations` 为空，也要区分未检测到修复与没有可用的反馈结果。上述字符串夹具只验证启停行为，没有证明能识别所有超时场景。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-17。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-17-01"></a>E-17-01 | 创建规则 → 网关动作 · 校验与转换 | [lib/shared/schemas/http-requests.ts L91](../../../lib/shared/schemas/http-requests.ts#L91) · [lib/http/routes/guardRules.ts L176](../../../lib/http/routes/guardRules.ts#L176) · [lib/http/middleware/gatewayMiddleware.ts L37](../../../lib/http/middleware/gatewayMiddleware.ts#L37) · [lib/http/HttpServer.ts L186](../../../lib/http/HttpServer.ts#L186) | 间接覆盖 [test/integration/ZodSchemas.test.ts L229](../../../test/integration/ZodSchemas.test.ts#L229) 测试直接验证缺少 pattern 时拒绝请求体，没有通过 HTTP 检查字段转换和网关分派。 |
| <a id="E-17-02"></a>E-17-02 | 网关动作 → 规则服务 · 调用创建方法 | [lib/http/HttpServer.ts L229](../../../lib/http/HttpServer.ts#L229) · [lib/governance/gateway/GatewayActionRegistry.ts L126](../../../lib/governance/gateway/GatewayActionRegistry.ts#L126) · [lib/injection/modules/GuardModule.ts L25](../../../lib/injection/modules/GuardModule.ts#L25) · [lib/governance/gateway/Gateway.ts L228](../../../lib/governance/gateway/Gateway.ts#L228) | 间接覆盖 [test/unit/GuardModuleFileFirst.test.ts L51](../../../test/unit/GuardModuleFileFirst.test.ts#L51) 服务夹具检查创建规则并同步后文件存在，未经过网关动作。 |
| <a id="E-17-03"></a>E-17-03 | 单文件请求 → 检查引擎 · 按语言检查 | [lib/http/routes/guard.ts L58](../../../lib/http/routes/guard.ts#L58) · [lib/http/routes/guard.ts L105](../../../lib/http/routes/guard.ts#L105) · [lib/http/routes/guard.ts L61](../../../lib/http/routes/guard.ts#L61) | 直接覆盖 [test/integration/TaskGuardApi.test.ts L67](../../../test/integration/TaskGuardApi.test.ts#L67) 通过真实文件检查端点确认返回违规数组。该断言没有要求某个具体规则命中。 |
| <a id="E-17-04"></a>E-17-04 | 单文件请求 → 修复反馈 · 对照上次结果 | [lib/http/routes/guard.ts L84](../../../lib/http/routes/guard.ts#L84) · [lib/injection/modules/GuardModule.ts L109](../../../lib/injection/modules/GuardModule.ts#L109) | 间接覆盖 [test/integration/GuardServiceFlow.test.ts L133](../../../test/integration/GuardServiceFlow.test.ts#L133) 历史对比夹具直接断言已修复的规则编号，没有验证路由的异常处理或持久化成功。 |
| <a id="E-17-05"></a>E-17-05 | 启停请求 → 规则服务 · 启用或停用 | [lib/http/routes/guardRules.ts L275](../../../lib/http/routes/guardRules.ts#L275) · [lib/http/routes/guardRules.ts L292](../../../lib/http/routes/guardRules.ts#L292) | 间接覆盖 [test/unit/GuardModuleFileFirst.test.ts L60](../../../test/unit/GuardModuleFileFirst.test.ts#L60) 服务夹具直接验证停用并同步后不再命中。没有通过 HTTP 确认入口。 |
| <a id="E-17-06"></a>E-17-06 | 单文件请求 → 输入检查 · 先核实文件 | [lib/shared/schemas/http-requests.ts L239](../../../lib/shared/schemas/http-requests.ts#L239) · [lib/http/routes/guard.ts L39](../../../lib/http/routes/guard.ts#L39) | 直接覆盖 [test/integration/TaskGuardApi.test.ts L74](../../../test/integration/TaskGuardApi.test.ts#L74) 携带代码但缺少文件路径时，真实端点返回 success 为假。空字符串分支依据实现。 |
| <a id="E-17-07"></a>E-17-07 | 检查引擎 → 增强规则 · 按项目解析 | [lib/http/routes/guard.ts L209](../../../lib/http/routes/guard.ts#L209) · [lib/http/routes/guard.ts L232](../../../lib/http/routes/guard.ts#L232) · [lib/injection/modules/GuardModule.ts L45](../../../lib/injection/modules/GuardModule.ts#L45) | 未覆盖  没有针对引擎获取失败和增强规则注入异常的文件路由断言，不能由返回数组推断注入成功。 |
| <a id="E-17-08"></a>E-17-08 | 代码检查请求 → 规则服务 · 传入代码与编号 | [lib/shared/schemas/http-requests.ts L121](../../../lib/shared/schemas/http-requests.ts#L121) · [lib/http/routes/guardRules.ts L311](../../../lib/http/routes/guardRules.ts#L311) | 间接覆盖 [test/unit/GuardModuleFileFirst.test.ts L52](../../../test/unit/GuardModuleFileFirst.test.ts#L52) 服务夹具以指定语言检查代码。HTTP 的 ruleIds 筛选没有在该断言中验证。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 只有正文 · 能检索到一条超时规范 | [E-17-01](#E-17-01) · 尚未创建规则 | 仅源码 · 未找到该条件的专门断言。只有说明文字时不能证明已请求创建规则，需另查匹配条件和语言。 |
| 已停用 · 测试规则停用并同步后又检查相同代码 | [E-17-05](#E-17-05) | 间接覆盖 · [test/unit/GuardModuleFileFirst.test.ts L60](../../../test/unit/GuardModuleFileFirst.test.ts#L60)。服务夹具直接验证停用并同步后不再命中。没有通过 HTTP 确认入口。 |
| 已执行 · 接口返回 violations 数组 | [E-17-06](#E-17-06) → [E-17-03](#E-17-03) | 直接覆盖 · [test/integration/TaskGuardApi.test.ts L67](../../../test/integration/TaskGuardApi.test.ts#L67)。通过真实文件检查端点确认返回违规数组。该断言没有要求某个具体规则命中。 |
| 缺少文件路径 · 向单文件入口只传 content | [E-17-06](#E-17-06) | 直接覆盖 · [test/integration/TaskGuardApi.test.ts L74](../../../test/integration/TaskGuardApi.test.ts#L74)。携带代码但缺少文件路径时，真实端点返回 success 为假。空字符串分支依据实现。 |
| 空内容 · 有路径，content 是空字符串 | [E-17-06](#E-17-06) | 仅源码 · 未找到该条件的专门断言。空字符串由 !code 分支触发读取。缺少 filePath 的拒绝用例无法证明本次文件读取成功。 |
| 只查片段 · 使用规则检查入口，传入非空 code | [E-17-08](#E-17-08) | 间接覆盖 · [test/unit/GuardModuleFileFirst.test.ts L52](../../../test/unit/GuardModuleFileFirst.test.ts#L52)。服务夹具以指定语言检查代码。HTTP 的 ruleIds 筛选没有在该断言中验证。 |

继续阅读　[Guard 与规则反馈的文件依赖](../17/file-dependencies.md) · [候选、审核与发布](../14/README.md) · [检索与向量索引](../16/README.md) · [终端工具与沙箱](../18/README.md)
