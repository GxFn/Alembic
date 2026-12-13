import { renameSync } from 'node:fs';
import { mkdirSync, readdirSync, writeFileSync, existsSync, copyFileSync, rmSync } from 'node:fs';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { marked } from 'marked';
import { load, hashes, json, sha, inventory, git } from './scan.mjs';
import {
  meta,
  baselineCommit,
  files,
  edges,
  asserts,
  other,
  source,
  excerpt,
  assertion,
  symbolAt,
  scopeAt,
  depEdges,
  unique,
  version,
} from './facts.mjs';
import { entrypoints } from './entries.mjs';
import { compileFlows } from './flows.mjs';
const entries = entrypoints(edges);
const cmd = process.argv[2],
  docs = [],
  relations = new Set(),
  reviewed = {},
  check = (ok, msg) => assert.ok(ok, msg);
const att = 'plans/sources.lock.json',
  plan = 'plans/plan.md';
const tags = {
  '01': '架构基础',
  '02': '架构基础',
  '03': '架构基础',
  '04': '架构基础',
  '05': '架构基础',
  '06': '运行服务',
  '07': '运行服务',
  '08': '运行服务',
  '09': '知识生产',
  10: '知识生产',
  11: '知识生产',
  12: '知识生产',
  13: '知识生产',
  14: '知识消费',
  15: '知识消费',
  16: '知识消费',
  17: '知识消费',
  18: '可靠性与交付',
  19: '可靠性与交付',
  20: '可靠性与交付',
  21: '可靠性与交付',
  22: '知识生产',
};
const topics = readdirSync('maps')
  .filter((f) => !f.startsWith('.'))
  .sort();
const complete = true;
const safe = (x) => String(x).replaceAll('|', '&#124;').replaceAll('\n', ' ');
const relation = (e) => {
  check(!relations.has(e.id), '重复编号 ' + e.id);
  relations.add(e.id);
};
const cite = (f, id) => {
  (reviewed[f] ??= new Set()).add(id);
};
const gaps = edges.filter((e) => e.to.startsWith('unresolved:'));
for (const e of edges) {
  relation(e);
  check(files[e.from] && source(e.from)[e.line - 1], e.id);
  check(
    !e.to.startsWith('unresolved:') || /^(scripts|test)\//.test(e.from),
    '未解析 ' + e.from + ' ' + e.spec,
  );
  for (const m of e.member) {
    for (const u of m.uses) {
      check(source(e.from)[u.line - 1]?.includes(m.local), '绑定丢失 ' + e.id);
    }
  }
}
check(inventory.join('\n') === load('plans/inventory.txt').trim(), '库存漂移，请核对 git ls-files');
if (cmd === 'baseline') {
  check(!existsSync(att), '禁止重盖已审阅基线');
  check(git('rev-parse', 'HEAD') === baselineCommit, '基线不一致');
  for (const f of inventory) {
    check(sha(gitBlob(f)) === hashes[f], '未提交来源 ' + f);
  }
  json(att, { baselineCommit, hashes });
}
function gitBlob(f) {
  return execFileSync('git', ['show', baselineCommit + ':' + f], { cwd: '..', maxBuffer: 8e6 });
}
import { execFileSync } from 'node:child_process';
const lock = JSON.parse(load(att));
check(lock.baselineCommit === baselineCommit, '基线漂移');
for (const [f, h] of Object.entries(hashes)) {
  check(lock.hashes[f] === h, '来源漂移，需复审 ' + f);
}
for (const topic of topics) {
  const graph = JSON.parse(load('maps/' + topic + '/graph.json'));
  check(
    graph.id === topic && graph.edges.length >= 2 && graph.contracts.every((f) => hashes[f]),
    topic + ' 缺图源',
  );
  check(unique(graph.nodes.map((n) => n.name)).length === graph.nodes.length, topic + ' 重复节点');
  check(unique(graph.selected).length === graph.selected.length, topic + ' 重复依赖文件');
  check(unique(graph.cases.map((c) => c.key)).length === graph.cases.length, topic + ' 情境锚点重复');
  for (const r of graph.edges) {
    check(
      r.id.startsWith('E-' + topic.toUpperCase() + '-') &&
        r.label &&
        r.desc &&
        r.reason?.length > 5 &&
        r.refs.length,
      r.id,
    );
    relation(r);
    for (const a of r.refs) {
      check(a.line > 0 && a.end >= a.line && a.end <= source(a.path).length, a.path + ':' + a.line);
      assert.deepEqual(a.symbol, symbolAt(a.path, a.line, a.end));
      cite(a.path, r.id);
      a.code = excerpt(a.path, a.line, a.end);
      a.scope = scopeAt(a);
    }
    if (r.test) {
      assert.deepEqual(r.test, assertion(r.test.path, r.test.line));
      check(['直接覆盖', '间接覆盖'].includes(r.coverage), r.id + ' 缺测试标记');
      cite(r.test.path, r.id);
      r.test.code = excerpt(r.test.path, r.test.line, Math.min(r.test.end, r.test.line + 24));
    } else {
      check(r.coverage === '未覆盖', r.id + ' 无断言');
    }
    for (const k of [r.from, r.to]) {
      check(
        graph.nodes.find((n) => n.name === k),
        '孤立边 ' + k,
      );
    }
  }
  for (const n of graph.nodes) {
    const r = graph.edges.find((x) => x.id === n.evidence);
    check(
      r &&
        [r.from, r.to].includes(n.name) &&
        r.refs.some((s) => s.path === n.ref.path && s.line === n.ref.line),
      '节点依据 ' + n.name,
    );
    assert.deepEqual(n.ref.symbol, symbolAt(n.ref.path, n.ref.line, n.ref.end));
    n.ref.scope = scopeAt(n.ref);
  }
  for (const c of graph.cases) {
    check(
      c.options.length >= 2 &&
        c.options.every((o) => o.facts && o.answer && graph.edges.some((e) => e.id === o.evidence)),
      topic + ' 情境失去锚点',
    );
  }
  // 每个情境只复用真正覆盖自身条件的证据。显式 null 表示只有生产源码。
  for (const c of graph.cases) {
    for (const [idx, o] of c.options.entries()) {
      const identity = topic + '/' + c.key + '/' + idx;
      const e = graph.edges.find((e) => e.id === o.evidence);
      check(
        o.trace?.at(-1) === o.evidence && o.trace.every((id) => graph.edges.some((r) => r.id === id)),
        identity + ' 条件和关系不一致',
      );
      check(unique(o.trace).length === o.trace.length && e.refs[o.focus], identity + ' 路径或焦点缺失');
      if (!Object.hasOwn(o, 'test')) {
        o.test = e.test || null;
        o.coverage = o.test ? e.coverage : '仅源码';
        o.reason = e.reason;
      } else if (o.test) {
        assert.deepEqual(o.test, assertion(o.test.path, o.test.line), identity);
        o.test.code = excerpt(o.test.path, o.test.line, o.test.end);
        cite(o.test.path, identity);
      }
      check(
        o.reason?.length > 5 &&
          (o.test ? ['直接覆盖', '间接覆盖'].includes(o.coverage) : o.coverage === '仅源码'),
        identity + ' 缺少证据等级或说明',
      );
      o.pathLabel = o.trace.map((id) => {
        const r = graph.edges.find((x) => x.id === id);
        return id === e.id && o.label ? o.label : r.label;
      });
    }
  }
  // 手工调整走线仍必须与生产关系同向，且端点落在所引状态框边缘。
  if (graph.plan) {
    const { nodes, routes, width, height } = graph.plan;
    assert.deepEqual(Object.keys(nodes).sort(), graph.nodes.map((n) => n.name).sort());
    assert.deepEqual(Object.keys(routes).sort(), graph.edges.map((e) => e.id).sort());
    const onFrame = (name, [x, y]) => {
      const [left, top] = nodes[name];
      return (
        ((x === left || x === left + 162) && y >= top && y <= top + 54) ||
        ((y === top || y === top + 54) && x >= left && x <= left + 162)
      );
    };
    for (const e of graph.edges) {
      const { points, label } = routes[e.id];
      check(
        points.length >= 2 && onFrame(e.from, points[0]) && onFrame(e.to, points.at(-1)),
        e.id + ' 线与节点不匹配',
      );
      check(
        [...points, label].every(([x, y]) => x >= 0 && x <= width && y >= 0 && y <= height),
        e.id + ' 超出画布',
      );
      check(
        points.slice(1).every(([x, y], i) => (points[i][0] === x) !== (points[i][1] === y)),
        e.id + ' 需要正交折线',
      );
    }
  }
  for (const link of graph.entryPaths || []) {
    const entry = entries.find((e) => e.id === link.entry);
    const choice = graph.cases.find((c) => c.key === link.key)?.options[link.choice];
    check(
      entry &&
        choice &&
        link.text &&
        graph.edges.some((e) =>
          e.refs.some((r) => r.path === entry.file && r.line <= entry.end && r.end >= entry.line),
        ),
      topic + ' 入口和情境没有真实调用交集',
    );
  }
  const common = meta(graph, graph.selected);
  for (const name of graph.selected.length ? ['README', 'file-dependencies'] : ['README']) {
    const file = 'maps/' + topic + '/' + name + '.md',
      [, raw, body] = load(file).split(/^---\s*$/m);
    const h = JSON.parse(raw),
      dep = name !== 'README';
    check(
      h.id === topic + (dep ? '-files' : '') &&
        h.diagramId === (dep ? 'F-' : 'G-') + topic &&
        h.viewType === (dep ? '文件依赖' : graph.viewType),
      file + ' 元数据',
    );
    for (const [k, v] of Object.entries(common)) {
      assert.deepEqual(h[k], v, file + ' 复核 ' + k);
    }
    check(
      h.truthKind &&
        h.reviewDepth &&
        h.title &&
        body.includes('<!-- diagram -->') &&
        body.includes('<!-- evidence -->') &&
        (dep
          ? body.includes('](#I-') && !body.includes('只显示选定文件之间的字面量依赖。进入')
          : body.includes('异常与恢复')) &&
        body.includes('图中术语'),
      file,
    );
    const links = depEdges(graph.selected),
      resolved = unique(links.flatMap((e) => [e.from, e.to]));
    if (dep) {
      for (const f of graph.selected) {
        check(resolved.includes(f), topic + ' 未找到真实导入 ' + f);
      }
      check(links.length >= 2, topic + ' 依赖不足');
    }
    const portable = body.split('<!-- portable -->');
    check(
      (cmd === 'ledger' || portable[1]) && portable[0].includes('<!-- scenarios -->'),
      file + ' 缺少离线查证段',
    );
    // 离线文档使用同页锚点，浏览器反查同一个编号，不另维护一份编号表。
    const validIds = new Set((dep ? links : graph.edges).map((e) => e.id));
    const html = marked
      .parse(portable[0], { async: false })
      .replace(/href="\.\.\/([\w-]+)\/(README|file-dependencies)\.md"/g, (_, topicId, name) => {
        check(existsSync('maps/' + topicId + '/' + name + '.md'), file + ' 离线链接失效 ' + topicId);
        return 'href="#/doc/' + topicId + (name === 'README' ? '' : '-files') + '"';
      })
      .replace(/href="#([EI]-[\w-]+)"/g, (_, edgeId) => {
        check(validIds.has(edgeId), file + ' 引用当前图以外的证据 ' + edgeId);
        return 'class="inline-proof" href="#/doc/' + h.id + '?ev=' + edgeId + '"';
      })
      .replace(/href="#(A-[a-f0-9]+)"/g, (_, id) => {
        check(
          entries.some((e) => e.id === id),
          file + ' 入口锚点失效 ' + id,
        );
        return 'class="entry-jump" href="#/entry/' + id + '"';
      })
      .replaceAll('<table>', '<div class="guide-table"><table>')
      .replaceAll('</table>', '</table></div>');
    check(html.includes('class="inline-proof"'), file + ' 正文没有证据链接');
    check(!/\/Users\/|<script|javascript:/i.test(html), '不允许本机信息或脚本 ' + file);
    docs.push({
      ...h,
      file,
      topic,
      group: tags[topic] || (topic.startsWith('j') ? '业务旅程' : '初读路线'),
      html,
      graph: dep
        ? {
            selected: graph.selected,
            fileRouting: graph.fileRouting,
            placement: graph.filePlacement,
            order: graph.fileOrder,
            ids: links.map((e) => e.id),
            subject: '精选文件之间的直接引用',
            cases: [],
          }
        : graph,
    });
  }
}
if (complete) {
  const all = JSON.parse(load('plans/complete.json'));
  assert.deepEqual(topics, all.topics);
  check(new Set(entries.map((e) => e.id)).size === entries.length, '命令或路由重复');
  check(new Set(entries.map((e) => e.file + '#' + e.line)).size === entries.length, '入口声明重合');
  for (const e of entries) {
    check(
      source(e.file).length >= e.end &&
        e.line <= e.handler &&
        e.handlerEnd <= e.end &&
        /=>|function/.test(source(e.file)[e.handler - 1]),
      '处理器失配 ' + e.id,
    );
    if (e.mount) {
      check(source('lib/http/HttpServer.ts')[e.mount - 1].includes('this.app.use('), '挂载位置失配 ' + e.id);
    }
  }
  for (const d of docs) {
    for (const id of d.related) {
      check(
        docs.find((o) => o.id === id),
        d.file + ' 引用 ' + id,
      );
    }
    for (const [, link] of d.html.matchAll(/href="([^"]+)"/g)) {
      check(
        docs.some((o) => link === '#/doc/' + o.id) ||
          entries.some((e) => link === '#/entry/' + e.id) ||
          (link.startsWith('#/doc/' + d.id + '?ev=') &&
            (d.graph.ids ?? d.graph.edges.map((e) => e.id)).includes(link.split('?ev=')[1])),
        '链接失效 ' + link,
      );
    }
  }
  check(docs.filter((d) => d.id.endsWith('-files')).length === Object.keys(tags).length, '专题缺图');
  check(docs.flatMap((d) => d.graph.cases).length >= 10, '情境不足');
}
const { flows, ledger: flowLedger } = compileFlows(docs, entries);
const tracked = [...Object.keys(files)];
const signature = sha(
  JSON.stringify(docs) +
    JSON.stringify(flows) +
    load('scripts/flows.mjs') +
    load('src/flows.ts') +
    load('scripts/flow-browser.mjs') +
    sha(load('src/app.ts') + load('src/theme.css') + load('src/draw.ts') + load('static/index.html')) +
    sha(
      load('src/model.ts') +
        load('src/source.ts') +
        load('scripts/reading.mjs') +
        load('scripts/browser.mjs') +
        load('scripts/semantics.test.mjs') +
        load('scripts/facts.mjs') +
        load('scripts/entries.mjs') +
        load('scripts/atlas.mjs') +
        load('scripts/scan.mjs') +
        load('package-lock.json'),
    ) +
    JSON.stringify(hashes),
);
const metaInfo = {
  flows,
  entries,
  baselineCommit,
  version,
  signature,
  inventory: inventory.length,
  reviewed: Object.keys(reviewed).length,
  verified: tracked.filter((k) => reviewed[k]).length,
  other,
  gaps: gaps.map((e) => e.id),
};
console.log(
  cmd,
  docs.length,
  '篇 ·',
  tracked.length,
  '源码 ·',
  edges.length,
  '导入 ·',
  relations.size - edges.length,
  '业务边 ·',
  metaInfo.reviewed,
  '证据文件 ·',
  signature.slice(0, 12),
);
const ledger = () => {
  const summary = (name, content) => {
    if (cmd === 'ledger') {
      json(name, content);
    } else {
      assert.deepEqual(JSON.parse(load(name)), content, '台账失配 ' + name);
    }
  };
  summary('plans/entrypoints.json', entries);
  summary('plans/flows.json', flowLedger);
  const review = docs.flatMap((d) =>
    d.graph.cases.flatMap((c) =>
      c.options.map((o, i) => {
        const edge = d.graph.edges.find((e) => e.id === o.evidence);
        const ref = edge.refs[o.focus];
        return {
          document: d.id,
          case: c.key,
          choice: i,
          name: o.name,
          trace: o.trace,
          evidence: o.evidence,
          stop: o.halt || null,
          file: ref.path,
          line: ref.line,
          end: ref.end,
          scope: ref.scope,
          coverage: o.coverage,
          reason: o.reason,
          assertion: o.test ? [o.test.path, o.test.line, o.test.end, o.test.matcher] : null,
        };
      }),
    ),
  );
  summary('plans/scenarios.json', review);
  const saveTable = (name, table) => {
    if (cmd === 'ledger') {
      writeFileSync(name, table);
    } else {
      check(load(name) === table, '台账失配 ' + name);
    }
  };
  const count = (f) => edges.filter((e) => e.from === f).length;
  const lines = [
    '# 逐文件审阅台账',
    '',
    '2026-12-12 · ' +
      baselineCommit +
      '。符号与依赖取自 TypeScript AST。人工复核仅覆盖列出的锚点及上下文，不能外推至整份文件。未绑定锚点的测试未作断言审阅。',
    '',
    '| 路径 | 深度 | 直接引用处 | 对应证据 |',
    '|---|---|---:|---|',
  ];
  for (const f of inventory) {
    lines.push(
      '| ' +
        f +
        ' | ' +
        (reviewed[f]
          ? f.startsWith('test/')
            ? '断言与用例'
            : '路径与分支'
          : files[f]
            ? 'AST 库存'
            : '库存与摘要') +
        ' | ' +
        count(f) +
        ' | ' +
        [...(reviewed[f] || [])].join(' · ') +
        ' |',
    );
  }
  saveTable('plans/files.md', lines.join('\n') + '\n');
  const lists = [
    '# 逐图与逐文档审阅台账',
    '',
    '业务图逐边核对源码与断言。依赖图只证明导入，未以业务测试替代导入测试。见 proof/browser.json 的逐图回执。',
    '',
    '|图|文档|类型|关系|直接 / 间接 / 未覆盖|来源指纹前缀|',
    '|---|---|---:|---:|---|---|',
  ];
  for (const d of docs) {
    const g = d.graph;
    lists.push(
      '| ' +
        d.diagramId +
        ' | [' +
        safe(d.title) +
        '](../' +
        d.file +
        ') | ' +
        d.viewType +
        ' | ' +
        (g.ids ?? g.edges).length +
        ' | ' +
        (g.ids
          ? '0 / 0 / ' + g.ids.length
          : ['直接覆盖', '间接覆盖', '未覆盖']
              .map((k) => g.edges.filter((e) => e.coverage === k).length)
              .join(' / ')) +
        ' | ' +
        d.sourceFingerprint.slice(0, 16) +
        ' |',
    );
  }
  saveTable('plans/diagrams.md', lists.join('\n') + '\n');
  summary(
    'plans/dependencies.json',
    edges.map((e) => ({
      id: e.id,
      from: e.from,
      line: e.line,
      to: e.to,
      kind: e.style,
      coverage: '未覆盖',
      reason: '由 AST 验证导入语法，未找到或未逐一审阅该导入边的专属行为断言。',
    })),
  );
};
if (['ledger', 'structure', 'diagrams'].includes(cmd)) {
  ledger();
}
for (const d of docs) {
  const rel = d.graph.ids ? d.graph.ids.map((id) => edges.find((e) => e.id === id)) : d.graph.edges;
  const target = d.file;
  const table = [
    '',
    '## 离线查证',
    '',
    '[图源与分支说明](graph.json) · ' + d.diagramId + '。路径与行号对应 ' + baselineCommit.slice(0, 8) + '。',
    '',
    '| 编号 | 关系 | 来源 | 测试与范围 |',
    '|---|---|---|',
  ];
  const anchor = (path, line) => '[' + path + ' L' + line + '](../../../' + path + '#L' + line + ')';
  for (const e of rel) {
    const desc = e.style
      ? e.style + ' · ' + e.spec + (e.owner === '模块顶层' ? '' : ' · ' + e.owner)
      : e.from + ' → ' + e.to + ' · ' + e.label;
    const where = e.style ? anchor(e.from, e.line) : e.refs.map((r) => anchor(r.path, r.line)).join(' · ');
    const test = e.style
      ? '未覆盖，仅验证导入语法'
      : e.coverage + ' ' + (e.test ? anchor(e.test.path, e.test.line) : '') + ' ' + e.reason;
    table.push(
      '| <a id="' + e.id + '"></a>' + e.id + ' | ' + safe(desc) + ' | ' + where + ' | ' + test + ' |',
    );
  }
  const boundEntries = entries.filter((e) => d.html.includes('href="#/entry/' + e.id + '"'));
  if (boundEntries.length) {
    table.push(
      '',
      '### 声明与处理函数',
      '',
      '| 入口编号 | 命令或路由 | 声明 | 处理函数 |',
      '|---|---|---|---|',
    );
    for (const e of boundEntries) {
      table.push(
        '| <a id="' +
          e.id +
          '"></a>' +
          e.id +
          ' | ' +
          e.kind +
          ' · ' +
          safe(e.path) +
          ' | ' +
          anchor(e.file, e.line) +
          ' | ' +
          anchor(e.file, e.handler) +
          ' |',
      );
    }
  }
  if (d.graph.cases.length) {
    table.push('', '### 条件与判据', '', '| 已知条件 | 实际经过的关系 | 分支依据 |', '|---|---|---|');
    for (const c of d.graph.cases) {
      for (const o of c.options) {
        const citation = o.test ? anchor(o.test.path, o.test.line) : '未找到该条件的专门断言';
        table.push(
          '| ' +
            safe(o.name) +
            ' · ' +
            safe(o.facts) +
            ' | ' +
            o.trace.map((id) => '[' + id + '](#' + id + ')').join(' → ') +
            (o.halt ? ' · ' + safe(o.halt) : '') +
            ' | ' +
            safe(o.coverage) +
            ' · ' +
            citation +
            '。' +
            safe(o.reason) +
            ' |',
        );
      }
    }
  }
  const more = unique([...(docSibling(d) ? [docSibling(d)] : []), ...d.related]);
  if (more.length) {
    table.push(
      '',
      '继续阅读　' +
        more
          .map((id) => {
            const item = docs.find((o) => o.id === id);
            return (
              '[' +
              item.title +
              '](../' +
              item.topic +
              '/' +
              (item.graph.ids ? 'file-dependencies' : 'README') +
              '.md)'
            );
          })
          .join(' · '),
    );
  }
  const old = load(target).split('<!-- portable -->')[0].trimEnd();
  const text = old + '\n\n<!-- portable -->\n' + table.join('\n') + '\n';
  if (cmd === 'ledger') {
    writeFileSync(target, text);
  } else {
    check(load(target) === text, target + ' 离线证据失配');
  }
}
function docSibling(d) {
  return d.graph.ids ? d.topic : d.graph.selected.length ? d.id + '-files' : '';
}
if (cmd === 'build') {
  rmSync('.tmp/reader-next', { recursive: true, force: true });
  mkdirSync('.tmp/reader-next');
  copyFileSync('static/index.html', '.tmp/reader-next/index.html');
  copyFileSync('src/theme.css', '.tmp/reader-next/theme.css');
  copyFileSync('node_modules/elkjs/lib/elk.bundled.js', '.tmp/reader-next/elk.js');
  await build({
    entryPoints: ['src/app.ts'],
    outfile: '.tmp/reader-next/app.js',
    bundle: true,
    minify: true,
    target: 'es2022',
  });
  const imports = edges.map((e) => ({
    ...e,
    snippet: excerpt(e.from, e.line, e.end),
  }));
  // 仅发布有索引或证据锚点的行。浏览器永远不把 URL 中的路径交给磁盘读取。
  const slices = {};
  function include(path, line, end = line) {
    const lines = source(path);
    check(
      Number.isInteger(line) && line > 0 && end >= line && end <= lines.length,
      path + ' 行号越界 ' + line + '-' + end,
    );
    const dst = (slices[path] ??= {});
    for (let i = line; i <= end; i++) {
      dst[i] ??= excerpt(path, i, i);
    }
  }
  for (const e of entries) {
    include(e.file, e.line, e.end);
    if (e.mount) {
      include('lib/http/HttpServer.ts', e.mount);
    }
  }
  for (const d of docs) {
    for (const e of d.graph.edges || []) {
      for (const r of e.refs) {
        include(r.path, r.line, r.end);
      }
      if (e.test) {
        include(e.test.path, e.test.line, e.test.end);
      }
    }
    for (const c of d.graph.cases) {
      for (const o of c.options) {
        if (o.test) {
          include(o.test.path, o.test.line, o.test.end);
        }
      }
    }
  }
  for (const e of [...edges, ...gaps]) {
    include(e.from, e.line, e.end);
    for (const m of e.member) {
      for (const use of m.uses) {
        include(e.from, use.line);
      }
    }
  }
  for (const o of other) {
    include(o.f, o.line);
  }
  for (const f of Object.values(files)) {
    for (const x of f.defs) {
      include(f.path, x.line);
    }
  }
  for (const g of flows) {
    for (const scenario of g.scenes) {
      for (const step of scenario.steps) {
        for (const ref of Object.values(step.proof).flat()) {
          include(ref.path, ref.line, ref.end);
        }
      }
    }
  }
  const data = { ...metaInfo, docs, files, edges: imports, slices };
  const raw = JSON.stringify(data);
  check(!/\/Users\/|sk-[A-Za-z0-9_-]{28,}/.test(raw), '发布物包含本机信息');
  writeFileSync('.tmp/reader-next/atlas.json', raw);
  // 通过来源与脱敏检查后才替换预览资源，校验失败不清空原服务。
  mkdirSync('dist', { recursive: true });
  for (const name of ['elk.js', 'app.js', 'theme.css', 'atlas.json', 'index.html']) {
    renameSync('.tmp/reader-next/' + name, 'dist/' + name);
  }
}
if (cmd === 'diagrams') {
  const proof = JSON.parse(load('proof/browser.json'));
  check(proof.signature === signature && proof.status === 'pass', '浏览器回执过期');
  for (const d of docs) {
    for (const size of ['1280x720', '1440x900', '865x900', '390x844']) {
      const p = proof.views.find((r) => r.diagram === d.diagramId && r.size === size);
      check(
        p &&
          p.nodes === (d.graph.ids ? d.graph.selected.length : d.graph.nodes.length) &&
          p.edges > 0 &&
          p.overflow === 0 &&
          p.textErrors === 0 &&
          p.minLabelPx >= 12 &&
          p.overlaps.length === 0 &&
          (size !== '1440x900' || Boolean(p.evidenceJump)),
        '图形回执不足 ' + d.diagramId + size,
      );
    }
  }
  check(
    Object.keys(proof.screenshots).length >= 6 &&
      proof.views.length === docs.length * 4 &&
      proof.issues.length === 0 &&
      proof.interactions.length >= 13,
    '交互验证不足',
  );
  for (const [f, s] of Object.entries(proof.screenshots)) {
    check(sha((await import('node:fs')).readFileSync(f)) === s, '截图变化 ' + f);
  }
  const flowProof = JSON.parse(load('proof/flows/report.json'));
  check(
    sha(load('proof/flows/report.json')) === proof.flows &&
      flowProof.status === 'pass' &&
      flowProof.signature === signature,
    '推演回执过期',
  );
  check(flowProof.scenes.length === flowLedger.scenes && flowProof.roundTrips.length === 2, '推演覆盖不足');
  for (const g of flows) {
    for (const scene of g.scenes) {
      const row = flowProof.scenes.find((s) => s.group === g.id && s.scene === scene.id);
      check(
        row?.peer === scene.peer &&
          row?.edge === scene.steps.at(-1).edge &&
          row?.value === scene.fields[row.key],
        g.name + ' 结局失配',
      );
      assert.deepEqual(
        row.samples,
        scene.steps.map((m) => ({
          edge: m.edge,
          grade: m.grade,
          anchors: Object.values(m.proof).flat().length,
        })),
      );
    }
  }
  for (const w of [1440, 1280, 865, 390]) {
    for (const theme of ['light', 'dark']) {
      const image = flowProof.images.find((i) => i.width === w && i.theme === theme);
      check(
        image && sha((await import('node:fs')).readFileSync(image.path)) === image.hash,
        '推演截图失配 ' + w + ' ' + theme,
      );
    }
  }
  for (const width of [390, 1440]) {
    const sample = flowProof.roundTrips.find((t) => t.width === width);
    check(sample?.late.visible && sample?.strict.visible && sample?.batch.visible, '推演原图未定位 ' + width);
  }
  const readback = JSON.parse(load('proof/reading/report.json'));
  check(
    sha(load('proof/reading/report.json')) === proof.reading &&
      readback.signature === signature &&
      readback.status === 'pass',
    '条件与入口回执失配',
  );
  const conditions = JSON.parse(load('plans/scenarios.json'));
  check(
    readback.conditions.length === conditions.length &&
      readback.targeted.length === 24 &&
      readback.uniqueEntries === entries.length,
    '条件或入口覆盖缺失',
  );
  for (const row of conditions) {
    const sample = readback.conditions.find(
      (r) => r.document === row.document && r.case === row.case && r.choice === row.choice,
    );
    check(
      sample?.hit.visible &&
        sample.edge === row.evidence &&
        sample.source === row.file &&
        sample.line === row.line,
      '条件坐标失配 ' + row.name,
    );
    assert.deepEqual(sample.trace, row.trace);
    assert.deepEqual(sample.test, row.assertion?.slice(0, 2) || null);
  }
  for (const [name, img] of Object.entries(readback.images)) {
    check(
      sha((await import('node:fs')).readFileSync(img.path)) === img.hash &&
        sha((await import('node:fs')).readFileSync('proof/reading/before/' + name + '.jpg')) === img.before,
      '对照截图未更新 ' + name,
    );
  }
  console.log(
    '浏览器回执匹配',
    proof.views.length,
    conditions.length,
    '个条件',
    readback.uniqueEntries,
    '个声明',
  );
}
