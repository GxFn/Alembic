---
{
  "id": "04",
  "title": "容器与服务生命周期",
  "question": "为什么容器能换模型，却不能随意换项目？",
  "diagramId": "G-04",
  "viewType": "恢复决策",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "lib/injection/ServiceContainer.ts",
    "lib/injection/modules/InfraModule.ts",
    "lib/injection/modules/AiModule.ts",
    "lib/injection/modules/KnowledgeRetrievalModule.ts",
    "lib/infrastructure/cache/CacheCoordinator.ts",
    "lib/injection/ServiceMap.ts",
    "lib/injection/modules/AppModule.ts",
    "lib/injection/modules/KnowledgeModule.ts",
    "lib/injection/modules/GuardModule.ts",
    "lib/injection/modules/VectorModule.ts",
    "lib/injection/modules/AgentModule.ts",
    "lib/injection/modules/SignalModule.ts"
  ],
  "schemaPaths": [
    "lib/injection/ServiceMap.ts"
  ],
  "testPaths": [
    "test/integration/ServiceContainer.test.ts",
    "test/unit/EmbeddingIsolation.test.ts",
    "test/unit/CacheCoordinator.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "恢复决策所引路径或导入变化"
  ],
  "sourceFingerprint": "eb73eca5cf1722d5a8dd50c29887394de21bb1bc60ccaa7096a85ea26139270e",
  "related": [
    "03",
    "05",
    "13"
  ]
}
---

# 为什么容器能换模型，却不能随意换项目？

**模型切换只失效一组已登记的依赖。换项目会改变整个容器中数据库、路径和缓存的归属。** 新旧根都有值且不同，初始化会在替换组件之前抛错。

同事在甲项目用关键词搜到「超时」后切换了生成模型，搜索仍可用。这符合隔离测试。若接着要查乙项目，应由项目控制器激活乙的运行时。

<!-- diagram -->

## 图中术语

工厂是创建服务的函数。惰性单例先登记工厂，在第一次取用时构造并缓存对象。ServiceMap 给名字标注类型，真正提供对象的是注册表。

## 建立服务的顺序

容器先[检查项目根](#E-04-01)，再接收启动对象持有的数据库、配置与解析器。基础设施模块登记数据库取用函数。接着主动取得信号总线，再注册知识、向量、Guard 与 Agent 等模块。

调用 `get` 时，注册过的服务执行对应工厂。单例工厂会先查缓存。集成测试[连续获取两次](#E-04-04)，确认只构造一次。

## 三种变化，三种处理方式

| 变化 | 保留什么 | 重新处理什么 |
|---|---|---|
| 改项目根 | 原进程的服务归原项目 | 由控制器激活目标进程 |
| 切换生成模型 | [隔离夹具中的检索服务](#E-04-06) | 登记为依赖生成模型的实例 |
| 其他连接写库 | 当前连接和服务对象 | [规则缓存与搜索索引](#E-04-07) |

## 异常与恢复

找不到服务名时先查注册模块。能找到 database 工厂却读不到数据库时，检查启动组件是否注入。`reset()` 只清空实例缓存，用于测试；它不负责关库，也不会替用户完成[项目交接](../j6/README.md)。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-04。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-04-01"></a>E-04-01 | 初始化请求 → 拒绝切根 · 新旧根不同 | [lib/injection/ServiceContainer.ts L72](../../../lib/injection/ServiceContainer.ts#L72) | 未覆盖  未找到专门覆盖双根冲突的行为断言。 |
| <a id="E-04-02"></a>E-04-02 | 初始化请求 → 模块注册 · 根检查通过 | [lib/injection/ServiceContainer.ts L87](../../../lib/injection/ServiceContainer.ts#L87) · [lib/injection/ServiceContainer.ts L111](../../../lib/injection/ServiceContainer.ts#L111) · [lib/injection/modules/InfraModule.ts L46](../../../lib/injection/modules/InfraModule.ts#L46) | 间接覆盖 [test/integration/ServiceContainer.test.ts L93](../../../test/integration/ServiceContainer.test.ts#L93) 可取到数据库，未断言注册顺序。 |
| <a id="E-04-03"></a>E-04-03 | 模块注册 → 按名取用 · 按名查工厂 | [lib/injection/ServiceContainer.ts L288](../../../lib/injection/ServiceContainer.ts#L288) · [lib/injection/ServiceContainer.ts L307](../../../lib/injection/ServiceContainer.ts#L307) | 间接覆盖 [test/integration/ServiceContainer.test.ts L27](../../../test/integration/ServiceContainer.test.ts#L27) 只验证已注册服务返回值。 |
| <a id="E-04-04"></a>E-04-04 | 按名取用 → 实例缓存 · 首次构造并复用 | [lib/injection/ServiceContainer.ts L44](../../../lib/injection/ServiceContainer.ts#L44) | 直接覆盖 [test/integration/ServiceContainer.test.ts L41](../../../test/integration/ServiceContainer.test.ts#L41) 两次获取后断言工厂只执行一次。 |
| <a id="E-04-05"></a>E-04-05 | 实例缓存 → 模型依赖重建 · 切换生成模型 | [lib/injection/ServiceContainer.ts L173](../../../lib/injection/ServiceContainer.ts#L173) · [lib/injection/modules/AiModule.ts L109](../../../lib/injection/modules/AiModule.ts#L109) | 直接覆盖 [test/unit/EmbeddingIsolation.test.ts L242](../../../test/unit/EmbeddingIsolation.test.ts#L242) 测试切换生成模型后重新读取上下文增强器，确认对象发生更换。 |
| <a id="E-04-06"></a>E-04-06 | 实例缓存 → 保留检索实例 · 不变的向量配置 | [lib/injection/modules/AiModule.ts L113](../../../lib/injection/modules/AiModule.ts#L113) · [lib/injection/modules/KnowledgeRetrievalModule.ts L23](../../../lib/injection/modules/KnowledgeRetrievalModule.ts#L23) · [lib/injection/ServiceContainer.ts L173](../../../lib/injection/ServiceContainer.ts#L173) | 直接覆盖 [test/unit/EmbeddingIsolation.test.ts L244](../../../test/unit/EmbeddingIsolation.test.ts#L244) 测试比较切换前后搜索实例的身份，没有比较搜索结果。 |
| <a id="E-04-07"></a>E-04-07 | 模块注册 → 跨进程刷新 · 订阅库版本 | [lib/injection/ServiceContainer.ts L207](../../../lib/injection/ServiceContainer.ts#L207) · [lib/infrastructure/cache/CacheCoordinator.ts L97](../../../lib/infrastructure/cache/CacheCoordinator.ts#L97) | 间接覆盖 [test/unit/CacheCoordinator.test.ts L56](../../../test/unit/CacheCoordinator.test.ts#L56) 模拟版本增加会通知订阅者，未验证两个独立生产进程之间的实际刷新时延。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 仍是甲 · 新旧根相等 | [E-04-02](#E-04-02) | 仅源码 · 未找到该条件的专门断言。同根时能越过冲突检查，未找到专门断言再次注入同根的测试。 |
| 切换为乙 · 两个根均有值且不同 | [E-04-01](#E-04-01) | 仅源码 · 未找到该条件的专门断言。未找到专门覆盖双根冲突的行为断言。 |
| 未知服务名 · 根检查成功但没有工厂 | [E-04-02](#E-04-02) → [E-04-03](#E-04-03) · 抛出未注册错误 | 仅源码 · 未找到该条件的专门断言。ServiceContainer.get 在调用工厂前抛出 Error。现有用例只验证已注册服务，未找到未知名称的直接断言。 |
| 只切生成模型 · 独立向量配置不变，管理器切换成功 | [E-04-06](#E-04-06) | 直接覆盖 · [test/unit/EmbeddingIsolation.test.ts L244](../../../test/unit/EmbeddingIsolation.test.ts#L244)。测试比较切换前后搜索实例的身份，没有比较搜索结果。 |
| 读取依赖模型的服务 · 原增强器已缓存并登记为模型依赖 | [E-04-05](#E-04-05) | 直接覆盖 · [test/unit/EmbeddingIsolation.test.ts L242](../../../test/unit/EmbeddingIsolation.test.ts#L242)。测试切换生成模型后重新读取上下文增强器，确认对象发生更换。 |
| 另一个连接写库 · 常驻服务轮询到 data_version 变化 | [E-04-07](#E-04-07) | 间接覆盖 · [test/unit/CacheCoordinator.test.ts L56](../../../test/unit/CacheCoordinator.test.ts#L56)。模拟版本增加会通知订阅者，未验证两个独立生产进程之间的实际刷新时延。 |

继续阅读　[容器与服务生命周期的文件依赖](../04/file-dependencies.md) · [运行时启动与关闭](../03/README.md) · [工作空间与 Ghost](../05/README.md) · [模型与 Agent 执行](../13/README.md)
