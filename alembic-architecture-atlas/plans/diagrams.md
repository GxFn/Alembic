# 逐图与逐文档审阅台账

业务图逐边核对源码与断言。依赖图只证明导入，未以业务测试替代导入测试。见 proof/browser.json 的逐图回执。

|图|文档|类型|关系|直接 / 间接 / 未覆盖|来源指纹前缀|
|---|---|---:|---:|---|---|
| G-01 | [一个产品，五个仓库](../maps/01/README.md) | 总体架构 | 6 | 1 / 2 / 3 | e3e233dce8dc65f5 |
| F-01 | [一个产品，五个仓库的文件依赖](../maps/01/file-dependencies.md) | 文件依赖 | 9 | 0 / 0 / 9 | e3e233dce8dc65f5 |
| G-02 | [CLI 与知识生产](../maps/02/README.md) | 运行时序 | 8 | 0 / 8 / 0 | 063811180a70bee9 |
| F-02 | [CLI 与知识生产的文件依赖](../maps/02/file-dependencies.md) | 文件依赖 | 10 | 0 / 0 / 10 | 063811180a70bee9 |
| G-03 | [运行时启动与关闭](../maps/03/README.md) | 函数调用 | 7 | 2 / 4 / 1 | c7042abecdbb6b2b |
| F-03 | [运行时启动与关闭的文件依赖](../maps/03/file-dependencies.md) | 文件依赖 | 12 | 0 / 0 / 12 | c7042abecdbb6b2b |
| G-04 | [容器与服务生命周期](../maps/04/README.md) | 恢复决策 | 7 | 3 / 3 / 1 | eb73eca5cf1722d5 |
| F-04 | [容器与服务生命周期的文件依赖](../maps/04/file-dependencies.md) | 文件依赖 | 19 | 0 / 0 / 19 | eb73eca5cf1722d5 |
| G-05 | [工作空间与 Ghost](../maps/05/README.md) | 数据流 | 7 | 5 / 2 / 0 | 79c7fedd6257e496 |
| F-05 | [工作空间与 Ghost 的文件依赖](../maps/05/file-dependencies.md) | 文件依赖 | 18 | 0 / 0 / 18 | 79c7fedd6257e496 |
| G-06 | [后台服务与退出](../maps/06/README.md) | 运行时序 | 9 | 4 / 4 / 1 | 4190c6c256a81f07 |
| F-06 | [后台服务与退出的文件依赖](../maps/06/file-dependencies.md) | 文件依赖 | 15 | 0 / 0 / 15 | 4190c6c256a81f07 |
| G-07 | [HTTP 与网页托管](../maps/07/README.md) | 运行时序 | 7 | 0 / 5 / 2 | 0ab96f3a58006c19 |
| F-07 | [HTTP 与网页托管的文件依赖](../maps/07/file-dependencies.md) | 文件依赖 | 11 | 0 / 0 / 11 | 0ab96f3a58006c19 |
| G-08 | [实时通知与进度](../maps/08/README.md) | 数据流 | 8 | 7 / 1 / 0 | 68234f061ba2e340 |
| F-08 | [实时通知与进度的文件依赖](../maps/08/file-dependencies.md) | 文件依赖 | 10 | 0 / 0 / 10 | 68234f061ba2e340 |
| G-09 | [项目事实与代码图](../maps/09/README.md) | 数据流 | 8 | 8 / 0 / 0 | 5bdb2462ce851e24 |
| F-09 | [项目事实与代码图的文件依赖](../maps/09/file-dependencies.md) | 文件依赖 | 9 | 0 / 0 / 9 | 5bdb2462ce851e24 |
| G-10 | [知识生产调度](../maps/10/README.md) | 恢复决策 | 9 | 7 / 2 / 0 | 0663fb669d312314 |
| F-10 | [知识生产调度的文件依赖](../maps/10/file-dependencies.md) | 文件依赖 | 18 | 0 / 0 / 18 | 0663fb669d312314 |
| G-11 | [全量首扫](../maps/11/README.md) | 运行时序 | 8 | 3 / 3 / 2 | aca521166bacae2b |
| F-11 | [全量首扫的文件依赖](../maps/11/file-dependencies.md) | 文件依赖 | 10 | 0 / 0 / 10 | aca521166bacae2b |
| G-12 | [增量重扫与演化](../maps/12/README.md) | 数据流 | 9 | 1 / 4 / 4 | 3174b4947c772e4e |
| F-12 | [增量重扫与演化的文件依赖](../maps/12/file-dependencies.md) | 文件依赖 | 13 | 0 / 0 / 13 | 3174b4947c772e4e |
| G-13 | [模型与 Agent 执行](../maps/13/README.md) | 运行时序 | 9 | 6 / 2 / 1 | f212d6a889153c25 |
| F-13 | [模型与 Agent 执行的文件依赖](../maps/13/file-dependencies.md) | 文件依赖 | 13 | 0 / 0 / 13 | f212d6a889153c25 |
| G-14 | [候选、审核与发布](../maps/14/README.md) | 发布决策 | 9 | 9 / 0 / 0 | 382655b1257f98e2 |
| F-14 | [候选、审核与发布的文件依赖](../maps/14/file-dependencies.md) | 文件依赖 | 11 | 0 / 0 / 11 | 382655b1257f98e2 |
| G-15 | [Markdown 与 SQLite](../maps/15/README.md) | 恢复决策 | 6 | 3 / 3 / 0 | 49001584ef8cdca0 |
| F-15 | [Markdown 与 SQLite的文件依赖](../maps/15/file-dependencies.md) | 文件依赖 | 11 | 0 / 0 / 11 | 49001584ef8cdca0 |
| G-16 | [检索与向量索引](../maps/16/README.md) | 检索数据流 | 8 | 7 / 0 / 1 | 2f9b0894304cc231 |
| F-16 | [检索与向量索引的文件依赖](../maps/16/file-dependencies.md) | 文件依赖 | 12 | 0 / 0 / 12 | 2f9b0894304cc231 |
| G-17 | [Guard 与规则反馈](../maps/17/README.md) | 函数调用 | 8 | 2 / 5 / 1 | 349b47ca6cc5058f |
| F-17 | [Guard 与规则反馈的文件依赖](../maps/17/file-dependencies.md) | 文件依赖 | 18 | 0 / 0 / 18 | 349b47ca6cc5058f |
| G-18 | [终端工具与沙箱](../maps/18/README.md) | 恢复决策 | 5 | 3 / 2 / 0 | 081f6a60c3c85204 |
| F-18 | [终端工具与沙箱的文件依赖](../maps/18/file-dependencies.md) | 文件依赖 | 9 | 0 / 0 / 9 | 081f6a60c3c85204 |
| G-19 | [取消、中断与恢复](../maps/19/README.md) | 生命周期 | 10 | 8 / 2 / 0 | 7a3a55359ec828f8 |
| F-19 | [取消、中断与恢复的文件依赖](../maps/19/file-dependencies.md) | 文件依赖 | 8 | 0 / 0 / 8 | 7a3a55359ec828f8 |
| G-20 | [构建、安装与五仓合同](../maps/20/README.md) | 数据流 | 7 | 0 / 1 / 6 | 5f588bdfd10d440a |
| F-20 | [构建、安装与五仓合同的文件依赖](../maps/20/file-dependencies.md) | 文件依赖 | 7 | 0 / 0 / 7 | 5f588bdfd10d440a |
| G-21 | [端到端验收](../maps/21/README.md) | 验收路径 | 6 | 5 / 1 / 0 | a24b5b8996e345d4 |
| F-21 | [端到端验收的文件依赖](../maps/21/file-dependencies.md) | 文件依赖 | 10 | 0 / 0 / 10 | a24b5b8996e345d4 |
| G-22 | [严格生产与公开切换](../maps/22/README.md) | 生命周期 | 8 | 6 / 2 / 0 | 09494a37690de267 |
| F-22 | [严格生产与公开切换的文件依赖](../maps/22/file-dependencies.md) | 文件依赖 | 9 | 0 / 0 / 9 | 09494a37690de267 |
| G-j1 | [第一次建立项目上下文](../maps/j1/README.md) | 教学时序 | 8 | 2 / 4 / 2 | 868213358ba952b9 |
| G-j2 | [从终端选择扫描方式](../maps/j2/README.md) | 恢复决策 | 6 | 1 / 3 / 2 | 9f73aa1b8cb73550 |
| G-j3 | [从候选到实际消费](../maps/j3/README.md) | 运行时序 | 8 | 5 / 2 / 1 | 8b6ec2c6d6d3662c |
| G-j4 | [网页请求如何抵达服务](../maps/j4/README.md) | 运行时序 | 8 | 2 / 5 / 1 | e9cf39be33e39a9c |
| G-j5 | [一次分析中断后](../maps/j5/README.md) | 恢复决策 | 6 | 5 / 1 / 0 | 2aea099d0245db7e |
| G-j6 | [切换项目与隔离](../maps/j6/README.md) | 运行时序 | 8 | 6 / 2 / 0 | 22cc68265d2c9cf9 |
| G-objects | [核心对象](../maps/objects/README.md) | 对象关系 | 10 | 6 / 3 / 1 | a4c0228c2bb910e4 |
| G-overview | [项目总览](../maps/overview/README.md) | 总体架构 | 5 | 1 / 4 / 0 | 6768407c1f9ee145 |
| G-principles | [设计原则](../maps/principles/README.md) | 验证决策 | 6 | 6 / 0 / 0 | 76b032c620bf896a |
| G-story | [业务主线](../maps/story/README.md) | 教学时序 | 10 | 8 / 2 / 0 | a9360aff9de75e86 |
