---
{
  "id": "05",
  "title": "工作空间与 Ghost",
  "question": "同一份知识为什么会出现在两个代码目录下？",
  "diagramId": "G-05",
  "viewType": "数据流",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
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
    "03",
    "04",
    "06",
    "j6"
  ]
}
---

# 同一份知识为什么会出现在两个代码目录下？

**先分清源码、范围和存储。** 同一项目范围中的两个代码目录可以共享知识和任务目录。控制根为跨目录引用提供共同基准，存储由数据根决定。

设有两个同级仓库，分别实现网络客户端与业务调用。审核者在任一成员里打开工具，都希望找到同一条超时约定，又不希望把整个父目录纳入分析。

<!-- diagram -->

## 图中术语

`projectRoot` 是当前项目入口。`controlRoot` 是多目录范围的定位基准。`currentFolderId` 标识当前成员。`dataRoot` 决定数据库和知识文件存放在哪里。

## 三条容易混淆的路径

| 打开位置 | 宿主如何处理 | 凭什么判断 |
|---|---|---|
| 普通单目录 | 未指定模式时优先沿用旧登记 | 核对登记里的 ghost 值和解析器路径 |
| 已登记范围的成员 | 复用 [同一个外置数据根](#E-05-05) | 比较 projectScopeId 与 dataRoot |
| 控制根目录 | 可以找到范围，未必匹配成员 | 核对 [matched 与成员清单](#E-05-01) |

在本仓库创建范围时，主仓以控制根生成项目标识并指定 Ghost 存储。索引的相对路径以控制根为基准，实际成员仍由范围描述给出。目录里没有 .asd 时，应先看解析器返回的运行目录。

## 异常与恢复

如果构造器认为目标是多仓目录却找不到范围，会在登记前[拒绝初始化](#E-05-06)。先核对要加入的成员。若已登记但引用指向两个同名文件，则转查[来源消歧](../09/README.md)。

## 为什么不能只看当前目录

存储路径和可扫描的源码集合有不同用途。把整个父目录交给索引，可能引入未登记的代码。把成员目录直接当作数据根，则会漏掉共享的知识。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-05。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-05-01"></a>E-05-01 | 当前目录 → 范围解析 · 成员或控制根 | [lib/project-scope/ProjectScopeRegistry.ts L160](../../../lib/project-scope/ProjectScopeRegistry.ts#L160) · [lib/project-scope/ProjectScopeRegistry.ts L277](../../../lib/project-scope/ProjectScopeRegistry.ts#L277) | 直接覆盖 [test/unit/ProjectScopeRegistry.test.ts L106](../../../test/unit/ProjectScopeRegistry.test.ts#L106) 在已登记两个成员的夹具中，控制根能找到范围，但成员匹配标志为 false。 |
| <a id="E-05-02"></a>E-05-02 | 范围解析 → 单目录登记 · 未命中范围 | [lib/cli/SetupService.ts L131](../../../lib/cli/SetupService.ts#L131) | 直接覆盖 [test/unit/SetupService.test.ts L84](../../../test/unit/SetupService.test.ts#L84) 已有 Ghost 登记时，不带模式参数的 setup 构造结果仍为 Ghost。 |
| <a id="E-05-03"></a>E-05-03 | 单目录登记 → 数据根 · 计算运行路径 | [lib/cli/SetupService.ts L163](../../../lib/cli/SetupService.ts#L163) | 直接覆盖 [test/unit/SetupService.test.ts L171](../../../test/unit/SetupService.test.ts#L171) 测试从已登记的普通项目显式切到 Ghost，按原项目标识定位外部数据根。 |
| <a id="E-05-04"></a>E-05-04 | 数据根 → 写入范围 · 允许外置路径 | [lib/Bootstrap.ts L265](../../../lib/Bootstrap.ts#L265) | 间接覆盖 [test/unit/SetupService.test.ts L96](../../../test/unit/SetupService.test.ts#L96) 夹具只确认项目内没有创建运行配置，未直接检查路径守卫的许可集合。 |
| <a id="E-05-05"></a>E-05-05 | 范围解析 → 数据根 · 已登记多目录 | [lib/project-scope/ProjectScopeRegistry.ts L178](../../../lib/project-scope/ProjectScopeRegistry.ts#L178) · [lib/cli/SetupService.ts L131](../../../lib/cli/SetupService.ts#L131) · [lib/project-scope/ProjectScopeRegistry.ts L217](../../../lib/project-scope/ProjectScopeRegistry.ts#L217) | 直接覆盖 [test/unit/SetupService.test.ts L204](../../../test/unit/SetupService.test.ts#L204) 用成员目录构造初始化服务，得到控制范围下相同的运行路径。 |
| <a id="E-05-06"></a>E-05-06 | 范围解析 → 拒绝初始化 · 多仓未登记 | [lib/cli/SetupService.ts L145](../../../lib/cli/SetupService.ts#L145) · [lib/cli/SetupService.ts L801](../../../lib/cli/SetupService.ts#L801) | 直接覆盖 [test/unit/SetupService.test.ts L215](../../../test/unit/SetupService.test.ts#L215) 包含两个仓库的夹具触发缺范围异常。紧邻断言检查没有 projects.json。 |
| <a id="E-05-07"></a>E-05-07 | 范围解析 → 索引根 · 有控制根时优先 | [lib/project-scope/ProjectScopeAnalysis.ts L104](../../../lib/project-scope/ProjectScopeAnalysis.ts#L104) · [lib/project-scope/ProjectScopeAnalysis.ts L130](../../../lib/project-scope/ProjectScopeAnalysis.ts#L130) · [lib/injection/modules/AgentModule.ts L42](../../../lib/injection/modules/AgentModule.ts#L42) | 间接覆盖 [test/unit/ProjectScopeRegistry.test.ts L87](../../../test/unit/ProjectScopeRegistry.test.ts#L87) 直接证明控制根不在成员清单，具体索引参数仍以生产代码为准。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 首次单目录登记 · 未命中多目录范围，也没有原登记 | [E-05-01](#E-05-01) → [E-05-02](#E-05-02) | 仅源码 · 未找到该条件的专门断言。新建单目录时的缺省值由 existingEntry?.ghost ?? false 确定。已有项目的断言不能代替首次登记。 |
| 已有 Ghost · 先前按 Ghost 模式登记 | [E-05-01](#E-05-01) → [E-05-02](#E-05-02) | 直接覆盖 · [test/unit/SetupService.test.ts L84](../../../test/unit/SetupService.test.ts#L84)。已有 Ghost 登记时，不带模式参数的 setup 构造结果仍为 Ghost。 |
| 命中多目录范围 · 构造器首先取到范围解析器 | [E-05-01](#E-05-01) → [E-05-05](#E-05-05) | 直接覆盖 · [test/unit/SetupService.test.ts L204](../../../test/unit/SetupService.test.ts#L204)。用成员目录构造初始化服务，得到控制范围下相同的运行路径。 |
| 多仓没有范围 · 通过了多仓特征判断，尚未登记成员 | [E-05-01](#E-05-01) → [E-05-06](#E-05-06) | 直接覆盖 · [test/unit/SetupService.test.ts L215](../../../test/unit/SetupService.test.ts#L215)。包含两个仓库的夹具触发缺范围异常。紧邻断言检查没有 projects.json。 |

继续阅读　[工作空间与 Ghost 的文件依赖](../05/file-dependencies.md) · [运行时启动与关闭](../03/README.md) · [容器与服务生命周期](../04/README.md) · [后台服务与退出](../06/README.md) · [切换项目与隔离](../j6/README.md)
