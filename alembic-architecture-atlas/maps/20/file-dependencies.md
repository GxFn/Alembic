---
{
  "id": "20-files",
  "title": "构建、安装与五仓合同的文件依赖",
  "question": "构建、安装与五仓合同的文件依赖",
  "diagramId": "F-20",
  "viewType": "文件依赖",
  "truthKind": "TypeScript AST · 选定子图",
  "reviewDepth": "精选文件与语法依赖",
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
    "20"
  ]
}
---

# 构建、安装与五仓合同的文件依赖

从 workspace-source.mjs 查看哪些脚本依赖同一套来源解析。另一个汇合处是 Dashboard 产物元数据，构建、暂存和校验都会用到它。

npm run 命令不会形成模块导入边。构建顺序应对照根脚本；本页保留脚本之间真实的静态关系。

<!-- diagram -->

## 图中术语

箭头从导入方指向被引用文件。类型仅在编译期生效，动态导入记录可用的加载路径。同向合线可能包含多种引用，点选具体编号后可分别检查。

## 沿导入核对使用位置

先对比 [Core 构建入口](#I-40b0d9409feb)和[开发链接](#I-7f2e09c8c16c)对源码位置的解析，再对比[暂存](#I-3bd89cff174a)与[验包](#I-1cd3317f3fd8)怎样读取网页来源。这样可以区分本机工作区与发布目录。

## 发布校验为什么不连接到开发链接脚本？

workspace-source.mjs 解析本地与后备源码位置。构建、开发链接和网页来源记录会导入它。发布暂存还要直接取得两份私有包的编译产物。

npm 子命令和子进程不产生静态模块边。定位网页版本不一致时，先查构建侧元数据写入，再查验证侧如何比对来源指纹。命令行版本一致不能代替资源核验。

<!-- scenarios -->

<!-- evidence -->

<!-- portable -->

## 离线查证

[图源与分支说明](graph.json) · F-20。路径与行号对应 515db00e。

| 编号 | 关系 | 来源 | 测试与范围 |
|---|---|---|
| <a id="I-a748eedc61ff"></a>I-a748eedc61ff | 静态 · ./dashboard-artifact-metadata.mjs | [scripts/build-dashboard.mjs L6](../../../scripts/build-dashboard.mjs#L6) | 未覆盖，仅验证导入语法 |
| <a id="I-4a63f5858a3d"></a>I-4a63f5858a3d | 静态 · ./workspace-source.mjs | [scripts/build-dashboard.mjs L11](../../../scripts/build-dashboard.mjs#L11) | 未覆盖，仅验证导入语法 |
| <a id="I-40b0d9409feb"></a>I-40b0d9409feb | 静态 · ./workspace-source.mjs | [scripts/core-source-command.mjs L5](../../../scripts/core-source-command.mjs#L5) | 未覆盖，仅验证导入语法 |
| <a id="I-953b7dadeead"></a>I-953b7dadeead | 静态 · ./workspace-source.mjs | [scripts/dashboard-artifact-metadata.mjs L7](../../../scripts/dashboard-artifact-metadata.mjs#L7) | 未覆盖，仅验证导入语法 |
| <a id="I-7f2e09c8c16c"></a>I-7f2e09c8c16c | 静态 · ./workspace-source.mjs | [scripts/dev-link.mjs L6](../../../scripts/dev-link.mjs#L6) | 未覆盖，仅验证导入语法 |
| <a id="I-3bd89cff174a"></a>I-3bd89cff174a | 静态 · ./dashboard-artifact-metadata.mjs | [scripts/prepare-publish-staging.mjs L6](../../../scripts/prepare-publish-staging.mjs#L6) | 未覆盖，仅验证导入语法 |
| <a id="I-1cd3317f3fd8"></a>I-1cd3317f3fd8 | 静态 · ./dashboard-artifact-metadata.mjs | [scripts/verify-release-package-boundary.mjs L5](../../../scripts/verify-release-package-boundary.mjs#L5) | 未覆盖，仅验证导入语法 |

继续阅读　[构建、安装与五仓合同](../20/README.md)
