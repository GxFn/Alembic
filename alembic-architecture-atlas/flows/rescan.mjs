import { step as s, scenario, RESCAN } from './records.mjs';
const args = 'cli:948-957',
  plan = 'IncrementalRescanWorkflow:511-530',
  fill = 'IncrementalRescanWorkflow:690-694';
const open = s(
  '12-01',
  '保留快照',
  'rescan · 无等待',
  '读取旧知识与文件表',
  '普通重扫保留知识快照。限定项目非空、能读取旧路径表，且不使用控制器或按模块挖掘。这里不带 --wait。',
  { skipAsyncFill: 'true', 前一版路径: 'client.ts · store.ts' },
  'cli:948-957 IncrementalRescanWorkflow:232-269 IncrementalRescanWorkflow:291-309',
  '~KnowledgeRescanIntent:15',
  '意图测试覆盖增量清理与跳过填充，命令实参和路径表是推演前提。',
  args,
);
const audit = s(
  '12-08',
  '核对旧知识',
  '尚无执行清单',
  '路径之外还有审计',
  '设仓储可用且前置修复成功。来源引用与候选影响计划参与旧条目审计，审计还读取当前文件和旧条目。路径表不包含这些结果。',
  { 审计输入: '旧条目、当前文件、候选计划', 审计结果: '没有样例实测值' },
  'IncrementalRescanWorkflow:315-343 IncrementalRescanWorkflow:381-398 IncrementalRescanWorkflow:475-485',
  null,
  '不能从同名文件推断条目一定健康或一定衰减。',
  'IncrementalRescanWorkflow:475-482',
);
const gate = s(
  '12-05',
  '检查派发',
  '不进入 CLI 等待',
  '内部派发 0 项',
  '即使计划含执行维度，skipAsyncFill 仍阻止普通内部派发。计划为空另有保存快照分支，这组输入不足以判断是否走到那里。',
  { 实际传给派发器: '[] · 未调用', 模型填充: '未执行', 轮询: '未进入' },
  'IncrementalRescanWorkflow:690-695 IncrementalRescanWorkflow:772-777 IncrementalRescanWorkflow:822-845 cli:995-1008',
  null,
  '只证明这条普通命令不会调度内部维度，不排除审计、维护等其他操作。',
  fill,
);
const previous = { 'client.ts': 'timeout=30', 'store.ts': 'v1' };
const list = (a) => (a.length ? a.join(' · ') : '[]');
const snapshot = (o) =>
  Object.entries(o)
    .map(([k, v]) => k + ' (' + v + ')')
    .join(' · ');
function cut(id, title, peer, after) {
  const old = Object.keys(previous),
    now = Object.keys(after);
  const added = now.filter((f) => !old.includes(f)),
    deleted = old.filter((f) => !now.includes(f)),
    unchanged = now.filter((f) => old.includes(f));
  const changed = added.length + deleted.length;
  const diff = s(
    '12-06',
    '计算路径差集',
    title,
    changed ? 'full · 评估全部维度' : 'incremental · 0 条路径变化',
    '只按路径归类，交集进入 unchanged，modified 固定为空。变化数除以当前文件数（最小分母为 1）。full 在这里指文件评估范围，清理策略此前已经决定。',
    {
      added: list(added),
      deleted: list(deleted),
      unchanged: list(unchanged),
      modified: '[]',
      changeRatio: changed + ' / ' + now.length,
      '文件计划 mode': changed ? 'full' : 'incremental',
      affectedDimensions: changed ? '全部已知维度' : '[]',
    },
    'ProjectContextWorkflowFacts:277-285 ProjectContextWorkflowFacts:817-866',
    null,
    '用两版固定文件表按源码计算，未运行真实扫描。',
    'ProjectContextWorkflowFacts:817-823',
    { caseRef: changed ? undefined : 'scan/0' },
  );
  const align = s(
    '12-09',
    '送入计划',
    '等待重扫报告',
    '合并审计与差集',
    'changedFiles 拼接 added、modified、deleted。维度计划还接收审计结果、用户请求和维度定义。单凭两版文件无法还原 executionDimensions。',
    { changedFiles: list([...added, ...deleted]), executionDimensions: '证据不足 · 另看计划夹具' },
    'IncrementalRescanWorkflow:511-530 IncrementalRescanWorkflow:571-579',
    null,
    '公共合同在本仓调用处止步，不推定其他仓库的内部实现。',
    plan,
  );
  return scenario(
    id,
    title,
    peer,
    RESCAN,
    { '快照 A': snapshot(previous), '快照 B': snapshot(after) },
    [open, diff, audit, align, gate],
    (changed
      ? list([...added, ...deleted]) + ' 触发全部维度评估。'
      : 'client.ts 正文已变，路径差集仍为空。') + '本次未派发内部填充。',
    '12-06',
  );
}
export const rescan = {
  id: 'rescan',
  name: '路径快照',
  topics: ['12', 'j2', '09'],
  kind: '最小文件样例',
  question: '同一路径改了正文，重扫能看出什么？',
  premise: '同一项目，两版文件。只改第二版的一处。普通 rescan 不带 --wait，数据库与审计服务可用。',
  note: '括号内是帮助辨认内容的简写，文件快照只保存路径。新增与删除的分母不同。要判断哪些维度真正被选中，请切到「维度调度」查看独立夹具。',
  scenes: [
    cut('body', '同路径改正文', 'added', { ...previous, 'client.ts': 'timeout=60' }),
    cut('added', '新增文件', 'body', { ...previous, 'retry.ts': 'v1' }),
    cut('deleted', '删除文件', 'added', { 'client.ts': 'timeout=30' }),
  ],
};
const fixture = '!KnowledgeRescanPlan:84-92';
const cover = s(
  '12-04',
  '统计覆盖',
  '请求 3 个维度',
  'api 2 · ui 1 · storage 2',
  '沿用计划测试。目标各 2 条，api 存在严重衰减项，ui 有缺口，storage 覆盖充足。network 未被请求。',
  {
    targetPerDimension: '2',
    coverageByDimension: 'api 2 · ui 1 · storage 2',
    skippedByRequestDimensions: 'network',
  },
  'IncrementalRescanWorkflow:511-530',
  '=KnowledgeRescanPlan:99,100,101',
  '直接断言未选维度、覆盖数和缺口，测试调用公共计划接口。',
  fixture,
);
const choose = s(
  '12-04',
  '拆分执行目的',
  '需要新增 1 个维度',
  '核实 api · 产出 ui',
  '执行名单包含只需核实的 api。ui 要产出，storage 被跳过。这里统计的是维度，不是新增条目数。',
  { executionDimensions: 'api · ui', produceDimensions: 'ui', skippedDimensions: 'storage' },
  'IncrementalRescanWorkflow:571-590',
  '=KnowledgeRescanPlan:102,103,104,105',
  '直接断言两个执行维度和各自的 verify-only、produce、skip 模式。',
  fixture,
);
function scheduleScene(wait) {
  const sw = s(
    wait ? 'J2-04' : 'J2-03',
    '决定是否派发',
    wait ? 'rescan --wait' : 'rescan',
    wait ? '派发 api 与 ui' : '跳过普通填充',
    '固定使用普通非内联路径。CLI 在入口设定 skipAsyncFill，此处消费该值。只有允许内部填充且执行清单非空才把整份 executionDimensions 交给派发器。',
    {
      skipAsyncFill: String(!wait),
      传给派发器: wait ? 'api · ui' : '[] · 未调用',
      模型产出: wait ? '没有执行结果证据' : '未执行内部填充',
    },
    'cli:944-957 IncrementalRescanWorkflow:690-695 IncrementalRescanWorkflow:772-777 IncrementalRescanWorkflow:822-835',
    null,
    '按生产门槛推演给定计划的消费方式。计划测试没有执行派发器。',
    fill,
  );
  const report = s(
    'J2-05',
    '读取初始报告',
    wait ? '进入等待检查' : '直接返回报告',
    '两边都可显示 filling',
    '展示层只看是否要求生产会话、执行维度数与 inlineFill。这里两边都满足 asyncFill。CLI 还要同时检查 opts.wait 才会轮询。',
    { asyncFill: 'true', '报告 status': 'filling', 'CLI 轮询': wait ? '进入 · 终态未验证' : '未进入' },
    'ProjectContextPresenters:89-101 ProjectContextPresenters:130-139 cli:995-1017',
    null,
    '只推到初始报告及轮询入口，不预测后续等待时长。',
    args,
    { caseRef: wait ? undefined : 'report/0' },
  );
  return scenario(
    wait ? 'wait' : 'skip',
    wait ? '等待并派发' : '不等待',
    wait ? 'skip' : 'wait',
    RESCAN,
    { 命令开关: wait ? '--wait' : '省略', 固定计划: 'api · ui · storage，目标各 2' },
    [cover, choose, sw, report],
    wait
      ? 'api 和 ui 交给派发器，只有 ui 要产出。后续写入没有证据。'
      : '计划仍列出两项，派发为零。报告可以显示 filling。',
    wait ? 'J2-04' : 'J2-03',
  );
}
export const schedule = {
  id: 'schedule',
  name: '维度调度',
  topics: ['12', 'j2', '13'],
  kind: '计划夹具与消费代码',
  question: '计划列出两个维度，哪些会被派发？',
  premise:
    '固定公共计划测试的输入，只切换 --wait。在不使用控制器、分模块或内联填充的前提下，观察开关首次影响派发的位置。',
  note: '这份计划测试没有使用上一组的文件表。步骤从已有计划开始。先查执行模式，再看接收名单的派发器，最后看报告如何形成。',
  scenes: [scheduleScene(false), scheduleScene(true)],
};
