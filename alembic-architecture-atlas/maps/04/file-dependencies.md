---
{
  "id": "04-files",
  "title": "容器与服务生命周期的文件依赖",
  "question": "容器与服务生命周期的文件依赖",
  "diagramId": "F-04",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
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
    "04"
  ]
}
---

# 容器与服务生命周期的文件依赖

从 ServiceContainer.ts 向外看是模块注册。反向查看模块对容器的引用时，注意仅类型导入。判断是否发生了运行时依赖，需要核对实线和导入成员。

ServiceMap.ts 汇总类型名。服务能否实际取得还取决于注册工厂和绑定的组件。用相邻模式选择 GuardModule.ts 即可缩小范围。

<!-- diagram -->

## 图中术语

箭头从导入方指向被引用文件。类型仅在编译期生效，动态导入记录可用的加载路径。同向合线可能包含多种引用，点选具体编号后可分别检查。

## 沿导入核对使用位置

以 Guard 为例，容器[加载注册函数](#I-60172279060b)，模块反向引用的只是[容器类型](#I-de012b746695)。[缓存协调器](#I-17a76515526e)由宿主在满足数据库条件时建立，与服务名称的类型表分工不同。

## 登记一个名字以后，谁创建实例？

ServiceMap.ts 给类型系统提供名称与返回值。真正处理 database 的工厂在 InfraModule.register。对照 ServiceContainer 的 get，可以区分「没注册这个名字」与「注册了工厂却没有数据库对象」。

CacheCoordinator 在容器初始化末尾订阅回调。回调取得已经存在的 guardCheckEngine 或 searchEngine 实例。缓存协调器无需导入这两个引擎的实现，触发点要沿容器订阅位置追踪。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-04。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-17a76515526e"></a>I-17a76515526e | 静态 · ../infrastructure/cache/CacheCoordinator.js | [lib/injection/ServiceContainer.ts L8](../../../lib/injection/ServiceContainer.ts#L8) | 未覆盖，仅验证导入语法 |
| <a id="I-cb1f0e7a487d"></a>I-cb1f0e7a487d | 静态 · ./modules/AgentModule.js | [lib/injection/ServiceContainer.ts L9](../../../lib/injection/ServiceContainer.ts#L9) | 未覆盖，仅验证导入语法 |
| <a id="I-b7dd39751ea2"></a>I-b7dd39751ea2 | 静态 · ./modules/AiModule.js | [lib/injection/ServiceContainer.ts L10](../../../lib/injection/ServiceContainer.ts#L10) | 未覆盖，仅验证导入语法 |
| <a id="I-bcdd9f689614"></a>I-bcdd9f689614 | 静态 · ./modules/AppModule.js | [lib/injection/ServiceContainer.ts L11](../../../lib/injection/ServiceContainer.ts#L11) | 未覆盖，仅验证导入语法 |
| <a id="I-60172279060b"></a>I-60172279060b | 静态 · ./modules/GuardModule.js | [lib/injection/ServiceContainer.ts L12](../../../lib/injection/ServiceContainer.ts#L12) | 未覆盖，仅验证导入语法 |
| <a id="I-c20fb0804d07"></a>I-c20fb0804d07 | 静态 · ./modules/InfraModule.js | [lib/injection/ServiceContainer.ts L14](../../../lib/injection/ServiceContainer.ts#L14) | 未覆盖，仅验证导入语法 |
| <a id="I-3a46bcd76251"></a>I-3a46bcd76251 | 静态 · ./modules/KnowledgeModule.js | [lib/injection/ServiceContainer.ts L15](../../../lib/injection/ServiceContainer.ts#L15) | 未覆盖，仅验证导入语法 |
| <a id="I-b83514655908"></a>I-b83514655908 | 静态 · ./modules/SignalModule.js | [lib/injection/ServiceContainer.ts L16](../../../lib/injection/ServiceContainer.ts#L16) | 未覆盖，仅验证导入语法 |
| <a id="I-adb54810fb2e"></a>I-adb54810fb2e | 静态 · ./modules/VectorModule.js | [lib/injection/ServiceContainer.ts L17](../../../lib/injection/ServiceContainer.ts#L17) | 未覆盖，仅验证导入语法 |
| <a id="I-ba400608f426"></a>I-ba400608f426 | 类型 · ./ServiceMap.js | [lib/injection/ServiceContainer.ts L18](../../../lib/injection/ServiceContainer.ts#L18) | 未覆盖，仅验证导入语法 |
| <a id="I-a44abfb10938"></a>I-a44abfb10938 | 类型 · ../infrastructure/cache/CacheCoordinator.js | [lib/injection/ServiceMap.ts L97](../../../lib/injection/ServiceMap.ts#L97) | 未覆盖，仅验证导入语法 |
| <a id="I-3234387dfefb"></a>I-3234387dfefb | 类型 · ../ServiceContainer.js | [lib/injection/modules/AgentModule.ts L28](../../../lib/injection/modules/AgentModule.ts#L28) | 未覆盖，仅验证导入语法 |
| <a id="I-7a4477a42441"></a>I-7a4477a42441 | 类型 · ../ServiceContainer.js | [lib/injection/modules/AiModule.ts L18](../../../lib/injection/modules/AiModule.ts#L18) | 未覆盖，仅验证导入语法 |
| <a id="I-90a22516ebf7"></a>I-90a22516ebf7 | 类型 · ../ServiceContainer.js | [lib/injection/modules/AppModule.ts L23](../../../lib/injection/modules/AppModule.ts#L23) | 未覆盖，仅验证导入语法 |
| <a id="I-de012b746695"></a>I-de012b746695 | 类型 · ../ServiceContainer.js | [lib/injection/modules/GuardModule.ts L23](../../../lib/injection/modules/GuardModule.ts#L23) | 未覆盖，仅验证导入语法 |
| <a id="I-b6f02184c3bc"></a>I-b6f02184c3bc | 类型 · ../ServiceContainer.js | [lib/injection/modules/InfraModule.ts L32](../../../lib/injection/modules/InfraModule.ts#L32) | 未覆盖，仅验证导入语法 |
| <a id="I-f630eef8df63"></a>I-f630eef8df63 | 类型 · ../ServiceContainer.js | [lib/injection/modules/KnowledgeModule.ts L23](../../../lib/injection/modules/KnowledgeModule.ts#L23) | 未覆盖，仅验证导入语法 |
| <a id="I-a8b7c1e492a2"></a>I-a8b7c1e492a2 | 类型 · ../ServiceContainer.js | [lib/injection/modules/SignalModule.ts L14](../../../lib/injection/modules/SignalModule.ts#L14) | 未覆盖，仅验证导入语法 |
| <a id="I-2d199011851f"></a>I-2d199011851f | 类型 · ../ServiceContainer.js | [lib/injection/modules/VectorModule.ts L17](../../../lib/injection/modules/VectorModule.ts#L17) | 未覆盖，仅验证导入语法 |

继续阅读　[容器与服务生命周期](../04/README.md)
