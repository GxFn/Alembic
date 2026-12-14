# 严格发布的模型身份与恢复

## 哪些操作需要第二个模型

普通对话、工具调用、代码扫描和单独的候选生成继续使用默认模型。单模型复核需要显式选择 Agent 的 `mode: 'advisory'`，结果可以作为建议，不能签发新的严格 G2 回执。

严格冷启动包含发布步骤，在重置前就需要两条已授权的路由。不能确认模型不同、部署不匹配或服务端不提供响应模型时，任务停止。请修正模型配置并重新申请授权，不能把通过条件降为两个不同的名称或两个不同的 API 密钥。

## 授权方需要提供什么

在已有授权的 `planning` 下加入 `modelRoutes`，其中 `schemaVersion` 为 1，`producer` 和 `reviewer` 各有一份下表中的信息。把整个结构纳入原有授权摘要。授权方负责从可信部署目录获取不可变版本和模型指纹。无法取得时留在普通或建议模式。

| 字段 | 来源与约束 |
| --- | --- |
| `providerId` | 实际加载的 provider 标识。使用 Core 的 `canonicalModelProviderV1` 归一已知别名 |
| `modelId` | 此次请求的模型或已批准的别名，保留名称中的斜线 |
| `canonicalModelId` | 可信目录里跨部署共用的稳定标识。不能拼接角色、提示词、调用 ID 或评审方法 |
| `modelVersion` | 此部署实际返回的固定快照标识。用 SDK 响应外壳的 `model` 核对，Google 使用 `modelVersion` |
| `artifactHash` | 同一模型在不同部署下共用的 SHA-256 指纹，格式为 `sha256:` 加 64 位小写十六进制。不能把别名或角色字符串临时哈希后充当指纹 |
| `deploymentHash` | 调用 `@alembic/core/production` 的 `modelDeploymentHashV1(providerId, baseUrl)` 生成。端点不携带凭据、查询或片段 |

`planning.modelHash` 绑定生产模型的 `artifactHash`。原有 `planning.reviewer.identity` 绑定评审路由的 provider、请求模型及方法。实际凭据来自[宿主设置](environment-variables.md#independent-reviewer-for-strict-publication)。评审模型的语义处置校准与信任策略仍需按原流程批准。

同一指纹即同模型。指纹不同但模型名、版本或规范名冲突时归入无法确认。严格运行只接受独立性判断为 `different` 的组合。即使服务端使用不同的网关名称，只要返回的快照与授权不一致，响应就不进入严格生产。系统依赖可信目录和服务端如实报告，无法从匿名代理的两个字符串证明底层权重不同。

## 何时检查

1. 宿主在严格批次开始前校验授权，锁定当前生产 provider，创建独立的评审 provider。凭据和端点不会进入模型调用凭证。
2. 每次调用前后核对当前 provider、部署与服务端响应。热切换会使旧会话失效，即使随后切回相同名称。普通客户端允许的自动回退不能为严格批次提供另一模型的凭证。
3. 生产、评审两次执行分别绑定角色、运行 ID、调用 ID、加载摘要及输入输出摘要。评审器检查二者并把证据纳入裁决摘要。Core 再核验 G2 V3 证据、准入与参与者字段。
4. 在写入、恢复、切换公开路由之前再次校验。已完成的旧批次仅可按原格式只读复验，不能补签独立性。缺证的未完成批次需要重新授权。若切换发生在某项写入已完成之后，停止后续动作，不宣称已经回滚。

运行 `npm test -- test/unit/StrictModelExecution.test.ts` 检查真实依赖注入与适配器。运行 `npm test -- test/integration/StrictRecipePipelineFacade.integration.test.ts -t G2` 复验临时库写入、拒绝、修订与恢复。
