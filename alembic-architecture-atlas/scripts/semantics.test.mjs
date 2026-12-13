import test from 'node:test';
import assert from 'node:assert/strict';
import { edges, assertion, excerpt, scopeAt, symbolAt } from './facts.mjs';
import { entrypoints } from './entries.mjs';
import { load } from './scan.mjs';
const at = (file, line) => edges.find((e) => e.from === file && e.line === line);
const doc = (id) => JSON.parse(load('maps/' + id + '/graph.json'));
const cli = 'bin/cli.ts';
test('同一工作流按命令分开绑定，不能把 wait 的子串当成测试名', () => {
  const full = at(cli, 758),
    rescan = at(cli, 944);
  assert.equal(full.to, rescan.to);
  assert.notEqual(full.id, rescan.id);
  for (const [e, cmd, position] of [
    [full, 'alembic coldstart', 762],
    [rescan, 'alembic rescan', 948],
  ]) {
    assert.equal(e.owner, cmd);
    assert.equal(e.member[0].name, 'runGenerateWorkflow');
    assert.deepEqual(e.member[0].uses, [{ line: position, owner: cmd, role: '调用' }]);
    assert.ok(excerpt(e.from, e.line, e.end).includes(e.spec));
  }
  assert.equal(at(cli, 520).owner, 'alembic projects switch [target]');
});
test('异步加载的成员来自回调绑定，编号仍可用于旧深链接', () => {
  const ui = at('bin/daemon-server.ts', 232);
  assert.equal(ui.id, 'I-44956946388f');
  assert.equal(ui.member[0].name, 'runUiStartupTasks');
  assert.equal(ui.member[0].uses[0].owner, 'main');
  assert.equal(at(cli, 2457).member[0].uses[0].owner, 'runDirectStartDevServer');
  assert.equal(at('test/unit/ProjectContextWorkflowFacts.test.ts', 337).member[0].local, 'fs');
  assert.ok(!edges.some((e) => e.viaThen && e.member.some((m) => m.name === 'then')));
});
test('控制器类型引用和实际加载不能按文件名去重', () => {
  const type = at(cli, 39),
    use = at(cli, 106);
  assert.equal(type.to, use.to);
  assert.equal(type.style, '类型');
  assert.ok(type.member.every((m) => m.type));
  assert.equal(use.style, '动态');
  assert.ok(use.member[0].uses.some((u) => u.role === '构造'));
});
test('路由回调、惰性注册与测试等待都按 AST 所属范围归类', () => {
  const read = at('lib/http/routes/knowledge.ts', 18).member.find(
    (m) => m.name === 'requireKnowledgeWriteReceipt',
  );
  assert.equal(read.uses.find((u) => u.line === 494).owner, 'router.post /batch-publish');
  assert.match(assertion('test/unit/SourceRefSyncConsumer.test.ts', 116).owner, /completed_with_errors/);
  const r = doc('02').edges.find((e) => e.id === 'E-02-05').refs[0];
  assert.deepEqual(symbolAt(r.path, r.line, r.end), r.symbol);
  assert.equal(scopeAt(r), 'alembic coldstart');
});
test('参数声明与实际使用分别查验，避免按命令帮助推断转发', () => {
  const all = entrypoints(edges);
  const ghost = all.find((e) => e.path === 'alembic ghost');
  assert.ok(ghost.args.some((a) => a.startsWith('[action]') && a.includes('默认 status')));
  assert.ok(all.find((e) => e.path === 'alembic rescan').args.some((a) => a.includes('--max-files')));
  assert.doesNotMatch(excerpt(cli, 948, 957), /maxFiles/);
  assert.ok(all.some((e) => e.path === '/api/v1/jobs/bootstrap' && e.mount === 259 && e.kind === 'POST'));
});
test('情境锚点不能把已有来源、写回执与发布成功混成同一状态', () => {
  const refs = (id, n) => doc(id).edges.find((e) => e.id === 'E-' + id.toUpperCase() + '-' + n);
  assert.equal(refs('02', '05').coverage, '间接覆盖');
  assert.ok(refs('02', '08').refs.some((r) => r.path.endsWith('GenerateEventEmitter.ts')));
  assert.equal(refs('objects', '08').test.line, 198);
  assert.equal(refs('19', '10').from, refs('19', '10').to);
  assert.equal(refs('14', '08').test.line, 163);
  assert.equal(refs('story', '05').test.matcher, 'toMatchObject');
  assert.equal(doc('story').viewType, '教学时序');
});

test('声明与文件概览分开，四个同文件入口定位到独立行段', () => {
  const records = entrypoints(edges);
  assert.equal(records.length, 207);
  assert.equal(new Set(records.map((e) => e.id)).size, 207);
  assert.equal(new Set(records.map((e) => e.file)).size, 27);
  const expected = [
    ['A-59b655bae6b8', 735, 745, 919],
    ['A-b86991b3fa5b', 925, 934, 1064],
    ['A-b14c904f2941', 289, 289, 312],
    ['A-a882c38180c8', 314, 314, 337],
  ];
  for (const [id, line, handler, end] of expected) {
    const entry = records.find((e) => e.id === id);
    assert.deepEqual([entry.line, entry.handler, entry.end], [line, handler, end]);
    if (entry.kind === 'POST') {
      assert.equal(entry.mount, 259);
    }
  }
});
test('按条件绑定源码和断言，跳过的分支不能借用相反用例', () => {
  const cases = JSON.parse(load('plans/scenarios.json'));
  assert.equal(cases.length, 104);
  const row = (c, i) => cases.find((o) => o.case === c && o.choice === i);
  assert.equal(row('root', 2).assertion, null);
  assert.equal(row('root', 2).coverage, '仅源码');
  assert.equal(row('root', 2).scope, 'get');
  assert.deepEqual(row('cancel', 2).trace, ['E-19-10']);
  assert.equal(row('cancel', 2).assertion[1], 524);
  assert.deepEqual(row('batch', 1).trace, ['E-14-07', 'E-14-08']);
  assert.equal(row('batch', 1).assertion[1], 163);
  assert.equal(row('cas', 1).assertion[1], 112);
  assert.equal(row('cas', 1).stop, '未进入公开准备');
  assert.ok(!row('cas', 1).trace.includes('E-22-04'));
});
test('普通全量登记完成监听之后再派发；属于源码顺序校验', () => {
  const g = doc('11'),
    ids = g.edges.map((e) => e.id);
  for (const id of ['E-11-06', 'E-11-07']) {
    assert.ok(ids.indexOf(id) > -1 && ids.indexOf(id) < ids.indexOf('E-11-05'));
  }
  const path = 'lib/recipe-pipeline/generate/ColdStartWorkflow.ts';
  const body = excerpt(path, 309, 356);
  for (const name of [
    'registerSourceRefSyncOnGenerateCompletion',
    'registerRecipeVectorGenerationOnGenerateCompletion',
  ]) {
    assert.ok(body.indexOf(name) >= 0 && body.indexOf(name) < body.indexOf('dispatchAiDimensionRuns('));
  }
});
