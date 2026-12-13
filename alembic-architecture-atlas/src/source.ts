import { $, caseEvidence, btn, browse, data, esc, hash, ico, read, type Data, type Evidence } from './model';
type Entry = Data['entries'][number];
type Origin = { href: string; graph: string; edge: Evidence | undefined };

export function locationLink(
  file: string,
  line: number,
  end = line,
  scope = '',
  text = '',
  origin = location.hash,
) {
  // 深链接中的 origin 只能指向图谱内部。源码定位可脱离浏览器历史独立使用。
  const q = new URLSearchParams({ path: file, line: String(line), end: String(end) });
  if (scope) {
    q.set('symbol', scope);
  }
  if (/^#\/(doc\/[\w-]+|file|entry\/A-[\w-]+|index|flows\/[\w/-]+)(\?|$)/.test(origin)) {
    q.set('from', origin);
  }
  return `<a class="path source-link" href="#/source?${esc(q)}">${esc(text || file + ' · ' + range(line, end))} ↗</a>`;
}
const range = (line: number, end: number) => 'L' + line + (end > line ? '–' + end : '');
export function entryLink(e: Entry, handler = false) {
  return '#/entry/' + e.id + (handler ? '?at=handler' : '');
}
function originLink(): Origin | undefined {
  const from = hash().get('from') || '';
  if (!/^#\/(?:doc\/[\w-]+|file|entry\/A-[\w-]+|index|flows\/[\w/-]+)(?:\?|$)/.test(from)) {
    return;
  }
  const [page, search] = from.split('?');
  const params = new URLSearchParams(search),
    ev = params.get('ev');
  const doc = data.docs.find((d) => read(d.id) === page);
  const rel = doc?.graph.edges?.find((e) => e.id === ev);
  const edge = rel ? caseEvidence(rel, doc, params) : undefined;
  params.set('at', 'diagram');
  params.set('view', 'graph');
  return { href: from, graph: ev ? page + '?' + params : '', edge };
}
function highlighted(line: string) {
  // 所有源码片段先转义，词法着色仅为阅读提示。真实行号始终来自源文件。
  const token =
    /((?:\/\/.*$)|(?:'[^'\n]*'|"[^"\n]*")|\b(?:const|return|import|from|export|function|if|else|await|async|new|true|false|undefined|null|try|catch|throw|type|interface|as)\b|\b\d+\b)/g;
  return line
    .split(token)
    .map((t, i) =>
      i % 2
        ? `<span class="tok-${t.startsWith('//') ? 'comment' : /^['"]/.test(t) ? 'string' : 'word'}">${esc(t)}</span>`
        : esc(t),
    )
    .join('');
}
export function codeBlock(path: string, first: number, last: number, mark: number, markEnd: number) {
  const rows = data.slices[path];
  const parts: string[] = [];
  if (
    !rows ||
    !Number.isInteger(first) ||
    !Number.isInteger(last) ||
    first < 1 ||
    last < first ||
    last - first > 5000
  ) {
    return '';
  }
  for (let n = first; n <= last; n++) {
    if (!Object.hasOwn(rows, n)) {
      return '';
    }
    const cls = n >= mark && n <= markEnd ? ' target' : '';
    parts.push(
      `<div class="source-line${cls}" data-line="${n}"><span>${n}</span><code>${highlighted(rows[n]) || ' '}</code></div>`,
    );
  }
  return `<div class="code-view" tabindex="0" role="region" aria-label="源码 ${range(first, last)}">${parts.join('')}</div>`;
}
function linkedEvidence(entry: Entry) {
  const links = data.docs.flatMap((d) =>
    (d.graph.edges || [])
      .filter((e) => e.refs.some((r) => r.path === entry.file && r.line <= entry.end && r.end >= entry.line))
      .map((e) => ({ d, e })),
  );
  links.sort((a, b) => Number(!/^\d+$/.test(a.d.id)) - Number(!/^\d+$/.test(b.d.id)));
  return links;
}
export function renderEntry(main: HTMLElement, id: string) {
  const current = data.entries.find((e) => e.id === id);
  if (!current) {
    main.innerHTML =
      '<div class="library constrained"><a href="#/entrypoints">入口未收录，返回命令与路由</a></div>';
    return;
  }
  const e = current,
    isCli = e.kind === 'CLI',
    handler = hash().get('at') === 'handler';
  const linked = linkedEvidence(e);
  const journeys = data.docs.flatMap((d) =>
    (d.graph.entryPaths || []).filter((p) => p.entry === e.id).map((p) => ({ d, p })),
  );
  const mountPath = 'lib/http/HttpServer.ts';
  const target = handler ? e.handler : e.line;
  document.title = e.path + ' · Alembic';
  main.innerHTML = `<div class="library constrained source-page" data-entry-id="${e.id}">
 <div class="crumb"><a href="#/entrypoints">${ico('ArrowLeft', 14)} 命令与路由</a><span class="chip">${e.id}</span><div>${btn('copy', 'Link2', '复制链接', true)}</div></div>
 <h1 tabindex="-1"><em>${e.kind}</em> ${esc(e.path)}</h1>
 <div class="source-info"><code>${esc(e.file)} · ${range(e.line, e.end)}</code><a href="${browse(e.file)}">文件概览 ${ico('ArrowUpRight', 14)}</a></div>
 <div class="source-actions"><a class="${!handler ? 'selected' : ''}" href="${entryLink(e)}">声明 L${e.line}</a><a class="${handler ? 'selected' : ''}" href="${entryLink(e, true)}">处理函数 L${e.handler}</a>
 ${e.mount ? locationLink(mountPath, e.mount, e.mount, 'HttpServer.setupRoutes', '挂载 L' + e.mount) : ''}</div>
 <div class="source-grid"><div class="source-shell"><div class="source-bar">${ico('FileCode')}<b>${isCli ? 'Commander · action' : 'Express · ' + e.kind}</b><small>基线 ${data.baselineCommit.slice(0, 8)}</small></div>
 ${codeBlock(e.file, e.line, e.end, target, target)}
 </div><div class="source-links"><h3>沿实现查证</h3>
 ${journeys.map(({ d, p }) => `<a class="journey-entry" href="${read(d.id)}?case=${p.key}&choice=${p.choice}"><small>情境对照 · ${esc(d.title)}</small><b>${esc(p.text)} ↗</b></a>`).join('')}
 ${linked.length ? linked.map(({ e, d }) => `<a href="${read(d.id)}?ev=${e.id}"><em>${e.id}</em> <span>${esc(e.label)} ${ico('ArrowUpRight', 13)}</span><small>${esc(d.title)} · ${e.coverage === '未覆盖' ? '仅源码' : e.coverage}</small></a>`).join('') : '<p>此声明暂无逐条审阅的业务边。可沿文件引用继续查找。</p>'}
 </div></div>
 ${e.mount ? `<h3>服务端挂载</h3>${locationLink(mountPath, e.mount, e.mount, 'HttpServer.setupRoutes')}${codeBlock(mountPath, e.mount, e.mount, e.mount, e.mount)}` : ''}
 <div class="pager"><a href="#/entrypoints">← 更多命令与路由</a><a href="${browse(e.file)}">查看完整依赖 →</a></div></div>`;
  const viewer = $('.code-view', main);
  if (handler) {
    viewer.scrollTop = Math.max(
      0,
      $('.source-line.target', main).getBoundingClientRect().top - viewer.getBoundingClientRect().top - 15,
    );
  }
}
export function renderSource(main: HTMLElement) {
  const q = hash(),
    path = q.get('path') || '',
    line = Number(q.get('line')),
    end = Number(q.get('end') || q.get('line')),
    symbol = q.get('symbol');
  const back = originLink();
  const content = codeBlock(path, line, end, line, end);
  if (!content) {
    main.innerHTML =
      '<div class="library constrained">该位置没有随图谱收录。<a href="#/index">返回文件索引</a></div>';
    return;
  }
  document.title = path + ':' + line + ' · Alembic';
  const statement = path.startsWith('test/');
  const routes = data.entries.filter((e) => e.file === path && e.line <= end && e.end >= line);
  main.innerHTML = `<div class="library constrained source-page" data-source-start="${line}" data-source-end="${end}">
 <div class="crumb"><a href="${esc(back?.href || browse(path))}">${ico('ArrowLeft', 14)} ${back?.graph ? '返回证据' : back?.href.startsWith('#/flows/') ? '返回推演' : '返回索引'}</a>
 <span class="chip">${statement ? '测试' : path.endsWith('.json') ? '配置' : '实现'}</span>
 <div>${btn('copy', 'Link2', '复制链接', true)}</div></div>
 <h1 tabindex="-1">${esc(symbol || path.split('/').at(-1))}</h1>
 <div class="source-info"><code>${esc(path)} · ${range(line, end)}</code><a href="${browse(path)}">文件概览 ↗</a></div>
 <div class="source-actions">
 ${back?.graph ? `<a class="selected" data-return-graph href="${esc(back.graph)}">${ico('Network')}返回图中</a>` : ''}
 ${back?.edge?.test && !statement ? locationLink(back.edge.test.path, back.edge.test.line, back.edge.test.end, back.edge.test.owner, '查看测试断言', back.href) : ''}
 ${routes.map((e) => `<a href="${entryLink(e)}">${esc(e.path)} · 入口</a>`).join('')}</div>
 <div class="source-shell"><div class="source-bar">${ico('Braces')}<b>${statement ? '测试用例与断言' : '原始行段'}</b><small>基线 ${data.baselineCommit.slice(0, 8)}</small></div>${content}</div>
 ${back?.edge ? `<p>${esc(back.edge.id)}　${esc(back.edge.reason)}</p>` : ''}
 ${back?.graph ? `<a class="path" href="${esc(back.graph)}">↑ 返回图中</a>` : ''}</div>`;
}
