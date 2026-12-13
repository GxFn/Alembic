---
{
  "id": "20",
  "title": "构建、安装与五仓合同",
  "question": "本机 CLI 能运行，能说明发布包也能独立安装吗？",
  "diagramId": "G-20",
  "viewType": "数据流",
  "truthKind": "生产代码 · 静态审阅",
  "reviewDepth": "关键路径与分支逐条复核",
  "verifiedAt": "2026-12-12",
  "baselineCommit": "515db00eec92c5912753133a61e89832be0c5c80",
  "sourcePaths": [
    "package.json",
    "scripts/workspace-source.mjs",
    "scripts/core-source-command.mjs",
    "scripts/dev-link.mjs",
    "scripts/build-dashboard.mjs",
    "scripts/dashboard-artifact-metadata.mjs",
    "scripts/prepare-publish-staging.mjs",
    "scripts/verify-release-package-boundary.mjs",
    "scripts/postbuild.mjs"
  ],
  "schemaPaths": [
    "package.json",
    "tsconfig.json"
  ],
  "testPaths": [
    "test/unit/CliAo4.test.ts"
  ],
  "refreshTriggers": [
    "入口与分派变化",
    "入参、状态或恢复条件变化",
    "断言变化",
    "数据流所引路径或导入变化"
  ],
  "sourceFingerprint": "5f588bdfd10d440ad28847e83d829352a9c15449a0bc72182066d5ca817a1cd2",
  "related": [
    "01",
    "07",
    "22"
  ]
}
---

# 本机 CLI 能运行，能说明发布包也能独立安装吗？

**本机验证的是链接指向，发布验证的是包里带了什么。** 两个检查针对不同产物。根清单允许引用相邻仓库，发布暂存目录需要真正带上两个私有包。

例如，前端刚改完，本机运行 `alembic --version` 得到了预期版本，网页却还是旧的。此时还需要核对网页构建来源，不能只比较 CLI 版本号。

<!-- diagram -->

## 图中术语

`dist` 是编译目录。`file:` 引用本地包。`bundledDependencies` 列出需要随安装包携带的依赖。暂存目录用于装配和检查待发布文件。

## 四个检查点

| 检查 | 读什么 | 尚未证明什么 |
|---|---|---|
| 主仓 build | Core 编译、宿主 TypeScript、postbuild | Agent 和网页均已重新构建 |
| dev:link | [全局路径指回当前仓库](#E-20-05) | 离开工作区还能解析两个私有包 |
| build:dashboard | index.html 与前端来源元数据 | 已经进入最终发布包 |
| 发布暂存与校验 | [版本、依赖和来源指纹](#E-20-06) | 包已发布或用户已安装 |

## 异常与恢复

常规源码解析会先看兄弟目录，再按所需文件判断是否可用 vendor。发布暂存的[私有包打包函数](#E-20-03)直接指定两个相邻仓库并要求 dist，缺失时会终止。不能把开发期来源回退外推到暂存过程。

## 哪些检查彼此独立

网页入口存在只能证明有可挂载文件，构建元数据还需与源仓相符。插件共享清单则只检查约定的共同内容。主仓 npm 包不会因此接管插件发布。以上为脚本与合同审阅，没有执行安装或发布。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · G-20。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="E-20-01"></a>E-20-01 | 开发工作区 → 共享包产物 · 分别编译 | [package.json L57](../../../package.json#L57) · [scripts/workspace-source.mjs L6](../../../scripts/workspace-source.mjs#L6) · [scripts/core-source-command.mjs L15](../../../scripts/core-source-command.mjs#L15) · [scripts/dev-link.mjs L26](../../../scripts/dev-link.mjs#L26) | 未覆盖  本边按构建脚本审阅，未运行产品构建。 |
| <a id="E-20-02"></a>E-20-02 | 开发工作区 → 网页资源 · 构建与复制 | [scripts/build-dashboard.mjs L35](../../../scripts/build-dashboard.mjs#L35) · [scripts/dashboard-artifact-metadata.mjs L29](../../../scripts/dashboard-artifact-metadata.mjs#L29) | 未覆盖  类型快照相等不能验证 HTML 和静态资源来自哪一次构建。 |
| <a id="E-20-03"></a>E-20-03 | 共享包产物 → 发布暂存区 · 打包两份私有依赖 | [scripts/prepare-publish-staging.mjs L21](../../../scripts/prepare-publish-staging.mjs#L21) · [scripts/prepare-publish-staging.mjs L129](../../../scripts/prepare-publish-staging.mjs#L129) · [scripts/prepare-publish-staging.mjs L171](../../../scripts/prepare-publish-staging.mjs#L171) | 未覆盖  脚本声明和真实发布安装需区分，本次未生成产品包。 |
| <a id="E-20-04"></a>E-20-04 | 网页资源 → 发布暂存区 · 按清单复制 | [package.json L157](../../../package.json#L157) · [scripts/prepare-publish-staging.mjs L35](../../../scripts/prepare-publish-staging.mjs#L35) · [scripts/prepare-publish-staging.mjs L138](../../../scripts/prepare-publish-staging.mjs#L138) | 未覆盖  未对真实发布目录执行打包验收。 |
| <a id="E-20-05"></a>E-20-05 | 共享包产物 → 本机安装 · 验证开发链接 | [scripts/dev-link.mjs L34](../../../scripts/dev-link.mjs#L34) · [scripts/dev-link.mjs L227](../../../scripts/dev-link.mjs#L227) | 未覆盖  未重装或改变用户环境，检查依据来自实际脚本。 |
| <a id="E-20-06"></a>E-20-06 | 发布暂存区 → 制品校验 · 对照版本和来源 | [scripts/verify-release-package-boundary.mjs L50](../../../scripts/verify-release-package-boundary.mjs#L50) · [scripts/verify-release-package-boundary.mjs L106](../../../scripts/verify-release-package-boundary.mjs#L106) · [scripts/dashboard-artifact-metadata.mjs L81](../../../scripts/dashboard-artifact-metadata.mjs#L81) | 未覆盖  脚本内确有判定条件，本次未创建产品暂存包。 |
| <a id="E-20-07"></a>E-20-07 | 开发工作区 → 编译入口 · 准备命令文件 | [package.json L107](../../../package.json#L107) · [scripts/postbuild.mjs L15](../../../scripts/postbuild.mjs#L15) | 间接覆盖 [test/unit/CliAo4.test.ts L12](../../../test/unit/CliAo4.test.ts#L12) 断言只检查 package.json 的命令映射，不会验证文件权限或实际安装。 |

继续阅读　[构建、安装与五仓合同的文件依赖](../20/file-dependencies.md) · [一个产品，五个仓库](../01/README.md) · [HTTP 与网页托管](../07/README.md) · [严格生产与公开切换](../22/README.md)
