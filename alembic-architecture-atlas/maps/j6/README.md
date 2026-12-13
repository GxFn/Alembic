---
{
  "id": "j6",
  "title": "切换项目与隔离",
  "question": "已选中乙项目，为什么甲项目还在运行？",
  "diagramId": "G-j6",
  "viewType": "运行时序",
  "truthKind": "教学推演 · 生产路径与夹具分列",
  "reviewDepth": "关键路径与分支逐条复核",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "bin/cli.ts",
    "lib/daemon/runtime/ProjectRuntimeControl.ts",
    "lib/http/routes/projects.ts"
  ],
  "schemaPaths": [
    "lib/daemon/runtime/ProjectRuntimeControl.ts"
  ],
  "testPaths": [
    "test/unit/ProjectRuntimeControl.test.ts",
    "test/unit/ProjectsRoute.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "运行时序所引路径或导入变化"
  ],
  "sourceFingerprint": "22cc68265d2c9cf9939e7a23700eb6dc825f53c01f8e139a40d1cc2546755ab0",
  "related": [
    "04",
    "05",
    "06"
  ]
}
---

# 已选中乙项目，为什么甲项目还在运行？

**选择乙项目并不会停止甲。** 还要确认做的是单纯选择，还是一次切换。如果响应来自正在运行的甲服务，它甚至需要先把乙的地址交还给浏览器，才能结束自己。

图中第 1 步用于辨别入口。第 3、4 步是两种互斥的处理方式，最后一步仅针对需要延迟停止的 HTTP 路径。图中不会在同一次操作里停止甲两次。

<!-- diagram -->

## 图中术语

**selected** 记录操作目标。**active** 记录活动运行时。**handoff** 提供交接地址与目标状态。**deferredStopProject** 是本次答复结束后才准备停止的原项目。

## 正常路径与成功判据

**终端切换。** 控制器读取已登记的目标，确认路径存在。若原项目仍是活动项且根目录不同，通常先停甲，再启动或复用乙。最后检查目标是否就绪，并把结果交还给命令调用方。

**从甲的网页切换。** HTTP 路由会传递[允许延迟自停止的选项](#E-J6-07)。控制器还要验证当前进程确实对应甲。若乙就绪，返回交接结果。服务端在响应触发 finish 后再安排 50 毫秒定时器，尝试请求停止甲。这个事件表示服务端完成响应写出，不能据此推断用户已打开乙网页。

## 异常与恢复

目标启动失败时，两个分支后果不同。普通路径可能已经停了甲。延迟路径会在改写选择之前返回失败，并保留甲。成功响应中若只有待停止项目，仍应核对甲是否真的退出。[延迟停止](#E-J6-08)失败只会在服务端留警告，不能回头修改已发出的响应。

若只做了 select，持久记录保存的是乙且活动字段为空。此时甲自己的[当前运行视图](#E-J6-06)仍可能绑定甲。排查时先弄清读的是控制记录，还是某个进程返回的项目快照。

## 设计取舍与职责边界

控制器跨进程管理交接，服务容器只持有当前项目资源。判断切换是否完成，应核对目标就绪、返回地址与旧进程状态，不能只看页面标题。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-j6。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-J6-01"></a>E-J6-01 | 操作入口 → 项目控制器 · 选择目标 | [bin/cli.ts L428](../../../bin/cli.ts#L428) · [lib/daemon/runtime/ProjectRuntimeControl.ts L226](../../../lib/daemon/runtime/ProjectRuntimeControl.ts#L226) · [bin/cli.ts L519](../../../bin/cli.ts#L519) · [lib/daemon/runtime/ProjectRuntimeControl.ts L254](../../../lib/daemon/runtime/ProjectRuntimeControl.ts#L254) | 直接覆盖 [test/unit/ProjectRuntimeControl.test.ts L318](../../../test/unit/ProjectRuntimeControl.test.ts#L318) 普通选择夹具中，目标登记后没有活动运行项目。 |
| <a id="E-J6-06"></a>E-J6-06 | 项目控制器 → 控制记录 · 读取当前项目 | [lib/daemon/runtime/ProjectRuntimeControl.ts L193](../../../lib/daemon/runtime/ProjectRuntimeControl.ts#L193) · [lib/daemon/runtime/ProjectRuntimeControl.ts L632](../../../lib/daemon/runtime/ProjectRuntimeControl.ts#L632) · [lib/daemon/runtime/ProjectRuntimeControl.ts L675](../../../lib/daemon/runtime/ProjectRuntimeControl.ts#L675) | 直接覆盖 [test/unit/ProjectRuntimeControl.test.ts L544](../../../test/unit/ProjectRuntimeControl.test.ts#L544) 测试把旧选择指向另一项目，断言返回视图选择了当前 daemon 所在项目。 |
| <a id="E-J6-02"></a>E-J6-02 | 项目控制器 → 监督器 · 终端先停甲 | [lib/daemon/runtime/ProjectRuntimeControl.ts L349](../../../lib/daemon/runtime/ProjectRuntimeControl.ts#L349) · [lib/daemon/runtime/ProjectRuntimeControl.ts L370](../../../lib/daemon/runtime/ProjectRuntimeControl.ts#L370) | 直接覆盖 [test/unit/ProjectRuntimeControl.test.ts L672](../../../test/unit/ProjectRuntimeControl.test.ts#L672) 模拟监督器收到了原项目的停止请求。 |
| <a id="E-J6-07"></a>E-J6-07 | HTTP 路由 → 项目控制器 · 网页延迟停甲 | [lib/http/routes/projects.ts L196](../../../lib/http/routes/projects.ts#L196) · [lib/http/routes/projects.ts L253](../../../lib/http/routes/projects.ts#L253) · [lib/daemon/runtime/ProjectRuntimeControl.ts L370](../../../lib/daemon/runtime/ProjectRuntimeControl.ts#L370) · [lib/daemon/runtime/ProjectRuntimeControl.ts L1187](../../../lib/daemon/runtime/ProjectRuntimeControl.ts#L1187) | 直接覆盖 [test/unit/ProjectsRoute.test.ts L144](../../../test/unit/ProjectsRoute.test.ts#L144) 测试确认切换路由向控制器提供延迟自停止选项。 |
| <a id="E-J6-03"></a>E-J6-03 | 项目控制器 → 监督器 · 请求启动乙 | [lib/daemon/runtime/ProjectRuntimeControl.ts L398](../../../lib/daemon/runtime/ProjectRuntimeControl.ts#L398) | 直接覆盖 [test/unit/ProjectRuntimeControl.test.ts L673](../../../test/unit/ProjectRuntimeControl.test.ts#L673) 模拟监督器收到目标项目路径。 |
| <a id="E-J6-04"></a>E-J6-04 | 项目控制器 → 控制记录 · 保存就绪结果 | [lib/daemon/runtime/ProjectRuntimeControl.ts L427](../../../lib/daemon/runtime/ProjectRuntimeControl.ts#L427) | 直接覆盖 [test/unit/ProjectRuntimeControl.test.ts L684](../../../test/unit/ProjectRuntimeControl.test.ts#L684) 普通切换成功后，断言选中和活动字段都已指向目标项目。 |
| <a id="E-J6-05"></a>E-J6-05 | 项目控制器 → 操作入口 · 返回交接结果 | [lib/daemon/runtime/ProjectRuntimeControl.ts L449](../../../lib/daemon/runtime/ProjectRuntimeControl.ts#L449) · [lib/daemon/runtime/ProjectRuntimeControl.ts L1106](../../../lib/daemon/runtime/ProjectRuntimeControl.ts#L1106) · [lib/http/routes/projects.ts L285](../../../lib/http/routes/projects.ts#L285) | 间接覆盖 [test/unit/ProjectRuntimeControl.test.ts L722](../../../test/unit/ProjectRuntimeControl.test.ts#L722) 自停止夹具确认待停止字段，不代表原项目已实际结束。 |
| <a id="E-J6-08"></a>E-J6-08 | HTTP 路由 → 监督器 · 响应结束再停甲 | [lib/http/routes/projects.ts L270](../../../lib/http/routes/projects.ts#L270) · [lib/http/routes/projects.ts L301](../../../lib/http/routes/projects.ts#L301) | 间接覆盖 [test/unit/ProjectRuntimeControl.test.ts L724](../../../test/unit/ProjectRuntimeControl.test.ts#L724) 控制器层只断言尚未调用 stop，路由的 finish 回调是否执行完毕未被该断言覆盖。 |

### 条件与判据

| 已知条件 | 实际经过的关系 | 分支依据 |
|---|---|---|
| 只选乙 · 入口调用 selectProject | [E-J6-01](#E-J6-01) | 直接覆盖 · [test/unit/ProjectRuntimeControl.test.ts L318](../../../test/unit/ProjectRuntimeControl.test.ts#L318)。普通选择夹具中，目标登记后没有活动运行项目。 |
| 终端切换 · 甲是活动项，乙属于不同项目，未启用延迟停止 | [E-J6-06](#E-J6-06) → [E-J6-02](#E-J6-02) | 直接覆盖 · [test/unit/ProjectRuntimeControl.test.ts L672](../../../test/unit/ProjectRuntimeControl.test.ts#L672)。模拟监督器收到了原项目的停止请求。 |
| 由甲自己响应 · 甲正在处理切换且乙已就绪，操作成功，旧项目列为待停止 | [E-J6-07](#E-J6-07) → [E-J6-06](#E-J6-06) → [E-J6-03](#E-J6-03) → [E-J6-04](#E-J6-04) → [E-J6-05](#E-J6-05) → [E-J6-08](#E-J6-08) | 间接覆盖 · [test/unit/ProjectRuntimeControl.test.ts L724](../../../test/unit/ProjectRuntimeControl.test.ts#L724)。控制器层只断言尚未调用 stop，路由的 finish 回调是否执行完毕未被该断言覆盖。 |
| 乙启动失败 · 甲仍在处理请求且采用延迟自停止 | [E-J6-07](#E-J6-07) → [E-J6-06](#E-J6-06) → [E-J6-03](#E-J6-03) → [E-J6-04](#E-J6-04) · 保留旧记录 | 直接覆盖 · [test/unit/ProjectRuntimeControl.test.ts L770](../../../test/unit/ProjectRuntimeControl.test.ts#L770)。目标启动失败且原服务正在处理请求，断言控制记录的两个项目标识仍指向原目标。 |

继续阅读　[容器与服务生命周期](../04/README.md) · [工作空间与 Ghost](../05/README.md) · [后台服务与退出](../06/README.md)
