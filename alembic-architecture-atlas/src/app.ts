import {
  $,
  $$,
  btn,
  base,
  esc,
  data,
  doc,
  go,
  hash,
  ico,
  param,
  kind,
  browse,
  depOf,
  read,
  copy,
  info,
  type Icon,
  type Dep,
  type Doc,
  type Evidence,
  type Scenario,
} from './model';
import { caseEvidence, activeCase } from './model';
import { renderSource, renderEntry, locationLink, entryLink } from './source';
import { canonicalFlow, flowHits, flowReturn, renderFlows, topicFlows, wireFlowEvidence } from './flows';
import { canvas } from './draw';
const main = $('main'),
  dialog = $<HTMLDialogElement>('dialog');
const store = (k: string) => localStorage.getItem('atlas-v1-' + k) || '';
const save = (k: string, v: string) => localStorage.setItem('atlas-v1-' + k, v);
const starred = () => new Set(store('stars').split(',').filter(Boolean));
const intro = ['overview', 'story', 'objects', 'principles'];
const label = ['项目总览', '业务主线', '核心对象', '设计原则'];
const hints = [
  '先弄清谁用、在哪里运行',
  '跟一条超时约定走到检索',
  '分清候选、条目与任务',
  '理解失败时的取舍',
];
const groups = ['初读路线', '架构基础', '运行服务', '知识生产', '知识消费', '可靠性与交付', '业务旅程'];
const icons: Icon[] = [
  'Layers',
  'Terminal',
  'Box',
  'Blocks',
  'Settings2',
  'Server',
  'Share2',
  'Radio',
  'Network',
  'Workflow',
  'FlaskConical',
  'History',
  'Waypoints',
  'Check',
  'Database',
  'Telescope',
  'ShieldCheck',
  'Scan',
  'GitBranch',
  'Box',
  'Route',
  'Binary',
];
const topics = () => data.docs.filter((d) => /^\d+$/.test(d.id));
const ordered = () =>
  [...data.docs].sort((a, b) => {
    const i = intro.indexOf(a.id),
      j = intro.indexOf(b.id);
    return (i < 0 ? 10 : i) - (j < 0 ? 10 : j);
  });
const chapters = () => ordered().filter((d) => !d.graph.ids);
let chart: ReturnType<typeof canvas> | undefined;
let selection: Doc | undefined,
  last = '',
  filter = '全部',
  path = '',
  page = '',
  positionKey = '';
const jump = (id: string) => (doc(id) ? read(id) : '#/home');
const short = (d: Doc) =>
  d.graph.ids ? '文件依赖图' : intro.includes(d.id) ? label[intro.indexOf(d.id)] : d.title;
const stars = (d: Doc) =>
  `<button data-act="star" aria-label="收藏本页" title="收藏本页" class="${starred().has(d.id) ? 'saved' : ''}">${ico('Bookmark')}</button>`;
function top() {
  const home = page === 'home';
  $('header').innerHTML =
    `<div class="wrap ${home ? 'constrained' : ''}">${btn('menu', 'Menu', '图谱导航')}<a href="#/home" class="brand"><svg viewBox="0 0 36 36" width="35" height="35"><path fill="#a99aff" d="M11 2h14v3h-2v7l9 15-14 7L4 27l9-15V5h-2Z"/><path fill="#17162e" d="M16 5h4v8l7 12-9 5-9-5 7-12Z"/><path fill="#52e1cb" d="m5 25 13 6 13-6 2 3-15 7-15-7Z"/><path fill="#bfb6ff" d="m12 23 6-3 6 3-6 3Z"/></svg>Alembic</a>
 ${flowReturn()}<nav><a href="#/home" class="${home ? 'active' : ''}">图谱首页</a><a href="#/catalog" class="${['catalog', 'doc'].includes(page) ? 'active' : ''}">专题目录</a><a href="#/flows" class="${page === 'flows' ? 'active' : ''}">业务推演</a><a href="#/index" class="${['index', 'file'].includes(page) ? 'active' : ''}">文件索引</a></nav>
 <button data-act="search" class="search" aria-label="搜索图谱">${ico('Search')}<span>搜索图谱</span><kbd>⌘ K</kbd></button>${btn('book', 'Bookmark', '我的收藏') + btn('theme', document.documentElement.dataset.theme === 'light' ? 'Moon' : 'Sun', '切换主题')}</div>`;
}
function layers() {
  const set = [
    ['01', '本地存储', '15', '#47d7bd'],
    ['02', '共享内核', '01', '#5cc5cc'],
    ['03', '项目事实', '09', '#61a4ff'],
    ['04', '知识生产', '10', '#8687ff'],
    ['05', '运行服务', '06', '#9b8bff'],
    ['06', '产品入口', '02', '#beacff'],
  ];
  return `<svg class="stack" viewBox="0 0 570 410" aria-label="六个观察层，点击层名进入对应专题"><defs>
 <pattern id="dots" patternUnits="userSpaceOnUse" width="18" height="18"><circle cx="3" cy="3" r="0.9" fill="currentColor" opacity=".2"/></pattern>
 <pattern id="mesh" patternUnits="userSpaceOnUse" width="32" height="16"><path d="M0 8L16 0L32 8L16 16Z" fill="none" stroke="#efeaff" stroke-width=".65" opacity=".25"/></pattern>
 <linearGradient id="glass" x2="1" y2=".6"><stop stop-color="white" stop-opacity=".22"/><stop offset=".58" stop-color="white" stop-opacity=".02"/><stop offset="1" stop-color="white" stop-opacity=".14"/></linearGradient>
 <filter id="blur"><feGaussianBlur stdDeviation="14"/></filter>
 <path id="plate" d="M-148 -6L-13 -71Q0 -77 13 -71L148 -6Q161 0 148 6L13 71Q0 77 -13 71L-148 6Q-161 0 -148 -6Z"/></defs>
 <rect width="570" height="410" fill="url(#dots)"/>
 <g transform="translate(222 310)" fill="none" stroke="#40c9b5" stroke-opacity=".3"><use href="#plate" transform="scale(1.2)" stroke-dasharray="3 6"/><use href="#plate" fill="#50ecdb" filter="url(#blur)" opacity=".1"/></g>
 ${set
   .map(
     (
       [n, name, id, c],
       i,
     ) => `<a href="${jump(id)}" class="plate" style="--c:${c}" transform="translate(222 ${300 - i * 41})" aria-label="第 ${n} 层 ${name}"><title>${name} · ${doc(id)?.title || '专题'}</title>
 <g stroke="currentColor" stroke-width="1.25" stroke-linejoin="round">
 <use href="#plate" transform="translate(0 6)" fill="#15172a" fill-opacity=".88" opacity=".7"/>
 <use href="#plate" fill="#111628" fill-opacity=".83"/><use href="#plate" fill="currentColor" fill-opacity="${i === 5 ? '.36' : '.17'}"/><use href="#plate" fill="url(#glass)"/><use href="#plate" fill="url(#mesh)"/>
 <path d="M-118 5h30l29-15h30M-62 33l31-16h32l23 11h26l33-17h35 M-15-58l17 9v14l23 12h40l23-12" fill="none" stroke-width="1.5" opacity=".86"/>
 ${[
   [-118, 5],
   [-62, 33],
   [118, 11],
   [-15, -58],
   [88, -35],
   [24, 28],
 ]
   .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="currentColor"/>`)
   .join('')}
 <path d="M159 1H197" stroke-dasharray="2 4"/><circle cx="197" cy="1" r="2.4" fill="currentColor"/></g>
 <text x="210" y="6" fill="currentColor" font-family="monospace" font-size="14">${n}</text><text x="240" y="6" font-size="15">${name}</text>
 ${i === 5 ? '<g fill="#9582ff" stroke="#ded6ff"><path d="M-40-7L0-27L40-7V0L0 20L-40 0Z"/><path fill="#e6e0ff" d="M-40-7L0-27L40-7L0 13Z"/><path d="M-24-7L0-19L24-7L0 5Z"/></g>' : ''}</a>`,
   )
   .join('')}</svg>`;
}
function trail(home = false) {
  return `<div class="trail ${home ? 'first' : ''}">${intro.map((k, i) => `<a class="${k === selection?.id ? 'selected' : ''}" href="${jump(k)}"><em>0${i + 1}</em><div>${label[i]}${home ? '<small>' + hints[i] + '</small>' : ''}</div></a>`).join('')}</div>`;
}
function home() {
  main.innerHTML = `<div class="home constrained"><section class="hero"><div><p class="eyebrow">ARCHITECTURE ATLAS <span>v${data.version}</span></p>
 <h1>架构与代码图谱</h1><p>跟着一条团队约定，看 Alembic 如何从源码中发现知识，经过审核，最终让开发者和 AI 在写代码时用上它。</p>
 <div class="stats"><a href="#/catalog"><b>${topics().length}</b> 专题</a><a href="#/catalog"><b>${data.docs.length}</b> 文档</a><a href="#/ledger"><b>${data.docs.length}</b> 图表</a></div>
 <div class="start"><a class="primary" href="${jump('overview')}">开始阅读 ${ico('ArrowRight')}</a><a class="secondary" href="${jump('01')}">${ico('Layers')}五仓架构</a><a class="teal" href="#/cases">${ico('GitBranch')}情境对照</a></div></div>
 <div class="figure">${layers()}</div></section>${trail(true)}
 <div class="question-links"><a class="home-flow" href="#/flows">${ico('Waypoints')} 业务推演</a><a href="#/doc/02">首扫完成，候选在哪？</a><a href="#/doc/14?case=batch&choice=1">已确认却没发布？</a><a href="#/doc/19?case=cancel&choice=2">取消后还能改回成功吗？</a></div>
 <section id="topics"><div class="filters"><h2>浏览专题</h2><div>${['全部', ...groups.slice(1, -1), '业务旅程'].map((s) => `<button data-filter="${s}">${s}</button>`).join('')}</div><div>${btn('grid', 'Grid2X2', '卡片视图') + btn('rows', 'List', '列表视图')}</div></div><div class="cards"></div></section>
 <footer><a href="#/ledger">图表与证据台账 ↗</a><a href="#/index">${Object.keys(data.files).length} 个代码文件</a><a href="#/entrypoints">命令与路由索引 ↗</a><span>核验基线　${data.baselineCommit.slice(0, 8)}</span></footer></div>`;
  cards();
}
function cards() {
  const list = store('view') === 'rows';
  $('.cards').classList.toggle('rows', list);
  $$('[data-filter]').forEach((el) => el.classList.toggle('selected', el.dataset.filter === filter));
  for (const name of ['grid', 'rows']) {
    $('[data-act=' + name + ']').classList.toggle(
      'selected',
      store('view') ? store('view') === name : name === 'grid',
    );
  }
  $('.cards').innerHTML = (
    filter === '业务旅程'
      ? chapters().filter((d) => d.group === filter)
      : topics().filter((d) => filter === '全部' || filter === d.group)
  )
    .map(
      (d, i) =>
        `<a href="${read(d.id)}"><div><span class="badge t${i % 4}">${ico(icons[+d.id - 1] || 'Route', 21)}</span><em>${d.id.toUpperCase()}</em></div><h3>${d.title}</h3><p>${d.question}</p><small>${d.group}　·　${doc(d.id + '-files') ? '2 篇　2 图' : '1 篇　1 图'} ${ico('ArrowUpRight', 15)}</small></a>`,
    )
    .join('');
}
function nav() {
  return `<aside><div class="aside-label">图谱导航</div>${groups
    .map((g) => {
      const ds = chapters().filter((d) => d.group === g);
      if (!ds.length) {
        return '';
      }
      return `<details ${g === selection?.group ? 'open' : ''}><summary>${ico(g === groups[0] ? 'BookOpen' : 'Layers', 15)}${g}${ico('ChevronDown', 14)}</summary>${ds.map((d) => `<div><a class="${d.id === selection?.id ? 'current' : ''}" href="${read(d.id)}"><em>${intro.includes(d.id) ? '0' + (intro.indexOf(d.id) + 1) : d.id}</em> ${short(d)}</a>${doc(d.id + '-files') ? '<a class="mini ' + (selection?.id === d.id + '-files' ? 'current' : '') + '" href="' + read(d.id + '-files') + '">' + ico('Network', 14) + ' 文件依赖</a>' : ''}</div>`).join('')}</details>`;
    })
    .join(
      '',
    )}<a href="#/entrypoints">命令与路由</a><a href="#/index">全局文件索引</a><a href="#/cases">情境对照</a><a href="#/ledger">审阅台账</a></aside>`;
}
function catalog(ledger = false) {
  const t = ledger ? '图表与证据台账' : '专题目录';
  main.innerHTML = `<div class="constrained library"><p class="eyebrow">ALEMBIC / ${ledger ? 'REVIEW' : 'CONTENTS'}</p><h1>${t}</h1><p>${ledger ? data.baselineCommit + ' · ' + data.reviewed + ' 个文件有业务代码或测试断言锚点。导入仅证明静态关系。' : '从产品场景开始，按需深入对象关系、调用顺序、文件依赖和断言。'} <a href="#/cases">情境对照 ↗</a></p>
 <div class="level-list">${[
   'L0 产品场景|overview',
   'L1 系统架构|01',
   'L2 对象关系|objects',
   'L3 文件依赖|02-files',
   'L4 函数与恢复|19',
   'L5 断言与证据|21?ev=E-21-01',
 ]
   .map((t) => {
     const [key, id] = t.split('|');
     return '<a href="' + read(id) + '">' + key + '</a>';
   })
   .join('')}<a href="#/entrypoints">命令与路由 ↗</a></div>
 ${groups
   .map(
     (g) =>
       `<h2>${g}</h2><div class="table">${ordered()
         .filter((d) => d.group === g)
         .map(
           (d) =>
             `<a href="${read(d.id)}"><em>${d.diagramId}</em><span>${ledger ? d.title : d.question}</span><small>${ledger ? d.verifiedAt + ' · ' + d.sourceFingerprint.slice(0, 10) : d.viewType}</small></a>`,
         )
         .join('')}</div>`,
   )
   .join('')}</div>`;
}
function cardSet(c: Scenario, id: string, index: number) {
  const o = c.options[index] || c.options[0];
  const href = (n: number) => read(id) + '?case=' + c.key + '&choice=' + n;
  return `<section class="case" id="case-${c.key}"><p class="eyebrow">情境对照</p><h3>${c.question}</h3><div class="options">${c.options.map((p, n) => `<a href="${href(n)}" class="${p === o ? 'selected' : ''}">${p.name}</a>`).join('')}</div>
 <dl><dt>已知事实</dt><dd>${o.facts}</dd><dt>可以确定</dt><dd><strong>${o.answer}</strong></dd><dt>路径</dt><dd class="trail-text">${o.pathLabel.join(' → ')}${o.halt ? ' · ' + o.halt : ''}</dd><dt>证据等级</dt><dd>${o.coverage} · ${o.reason}</dd></dl>
 <div class="actions"><a class="branch-proof" href="${href(Math.max(index, 0))}&ev=${o.evidence}">查看依据　${o.evidence} ↗</a><a class="branch-view" href="${href(Math.max(index, 0))}&view=graph">图中路径 ↗</a><button data-url="${href(Math.max(index, 0))}">${ico('Link2')}复制情境</button></div>
 <details><summary>整表对照</summary>${c.options.map((p, n) => `<a class="scenario-row" href="${href(n)}"><strong>${p.name}</strong><span>${p.facts}</span><span>${p.answer}</span></a>`).join('')}</details></section>`;
}
function cases() {
  main.innerHTML = `<div class="constrained library"><p class="eyebrow">SCENARIOS</p><h1>切换条件，核对结论</h1><input type="search" class="big" placeholder="搜索情境、选项或已知事实" aria-label="搜索情境"><div id="case-list"></div></div>`;
  const input = $<HTMLInputElement>('input.big'),
    render = () => {
      $('#case-list').innerHTML =
        chapters()
          .flatMap((d) =>
            d.graph.cases
              .filter((c) =>
                [c.question, ...c.options.map((o) => o.name + o.answer + o.facts + o.evidence)]
                  .join(' ')
                  .toLowerCase()
                  .includes(input.value.toLowerCase()),
              )
              .map(
                (c) =>
                  `<div class="case"><a href="${read(d.id)}?case=${c.key}&choice=0">${d.title} ↗</a><h3>${c.question}</h3>${c.options.map((o, i) => `<a class="scenario-row" href="${read(d.id)}?case=${c.key}&choice=${i}"><b>${o.name}</b><span>${o.facts}</span><span>${o.answer}</span></a>`).join('')}</div>`,
              ),
          )
          .join('') || '未匹配到情境';
    };
  input.oninput = render;
  render();
}
function lines(raw: string, start: number) {
  return `<pre>${esc(raw)
    .split('\n')
    .map((l, i) => `<span><i>${i + start}</i>${l}</span>`)
    .join('\n')}</pre>`;
}

function evidence(e: Evidence | Dep) {
  if ('member' in e) {
    return `<h3>${e.style}引用 · ${esc(e.spec)}</h3>${locationLink(e.from, e.line, e.end, e.owner)}<p>位于 ${esc(e.owner)}，指向 <a href="${browse(e.to)}">${esc(e.to)}</a></p>
  ${lines(e.snippet, e.line)}
  ${e.member
    .map(
      (
        m,
      ) => `<div class="member"><code>${esc(m.name)}${m.local && m.local !== m.name ? ' → ' + esc(m.local) : ''}</code> ${m.type ? '仅类型' : ''}
  <div>${m.uses.map((u) => `<span><strong>${u.role}</strong>　${locationLink(e.from, u.line, u.line, u.owner, 'L' + u.line)} · ${esc(u.owner)}</span>`).join('') || '未发现独立的本地绑定使用点，请核对导入表达式或再导出。'}</div></div>`,
    )
    .join('')}
  <p>未覆盖 · 静态依赖只证明引用存在。没有逐一认定专门验证这条导入的行为断言。</p>`;
  }
  const t = e.test;
  return `<h3>${e.from} → ${e.to}　${e.label}</h3><p>${e.desc}</p>
 ${e.refs.map((r) => `<p>${locationLink(r.path, r.line, r.end, r.scope)}　<code>${esc(r.scope)}</code> <small>${r.scope !== r.symbol.name ? esc(r.symbol.name) + ' · ' : ''}${r.symbol.kind} · L${r.symbol.line}</small></p>${lines(r.code, r.line)}`).join('')}
 <h4>测试断言　<span class="chip">${e.coverage}</span></h4><p>${e.reason}</p>
 ${t ? locationLink(t.path, t.line, t.end, t.owner) + '<small>　' + esc(t.owner) + '</small>' + lines(t.code, t.line) : ''}`;
}
function table(edges: (Dep | Evidence)[]) {
  return `<details id="proof"><summary>${ico('Braces')} 源码与测试证据 <small>${edges.length} 条</small>${ico('ChevronDown')}</summary>
 <div class="table">${edges.map((e) => `<button data-proof="${e.id}"><code>${e.id}</code><span>${esc(base(e.from))} → ${esc(base(e.to))}${'label' in e ? '　' + esc(e.label) : ''}</span><small>${'style' in e ? e.style + ' · L' + e.line : e.coverage}</small></button>`).join('')}</div>
 <div id="detail"></div></details>`;
}
function showProof(id: string, scroll = true) {
  const original = id.startsWith('I-')
    ? data.edges.find((e) => e.id === id)
    : selection?.graph.edges.find((e) => e.id === id);
  if (!original || !$('#proof')) {
    return;
  }
  const e = 'member' in original ? original : caseEvidence(original, selection);
  const proof = $<HTMLDetailsElement>('#proof');
  proof.open = true;
  const section = $('#detail');
  section.dataset.evidence = id;
  section.dataset.grade = 'member' in e ? '静态引用' : e.coverage;
  section.tabIndex = -1;
  section.innerHTML = `<div class="actions"><code>${id}</code><button data-act="backGraph">${ico('Network')}返回图中</button>${btn('copy', 'Link2', '复制证据', true)}</div>${!('member' in e) && e.test ? '<div class="assert-link">' + locationLink(e.test.path, e.test.line, e.test.end, e.test.owner, '核对测试断言 · ' + e.coverage) + '</div>' : ''}${evidence(e)}<button data-act="backGraph">↑ 返回图中</button>`;
  $$('[data-proof]').forEach((n) => n.classList.toggle('selected', n.dataset.proof === id));
  chart?.locate(id);
  if (scroll) {
    requestAnimationFrame(() => {
      section.focus({ preventScroll: true });
      section.scrollIntoView({ block: 'start' });
    });
  }
}
function scenario(d: Doc) {
  const key = hash().get('case');
  $('#scenarios').innerHTML = d.graph.cases
    .map((c) => cardSet(c, d.id, key === c.key ? Number(hash().get('choice')) : 0))
    .join('');
}
function article(d: Doc) {
  const siblings = [
    'overview',
    'story',
    'objects',
    'principles',
    ...topics().map((d) => d.id),
    ...chapters()
      .filter((d) => d.id.startsWith('j'))
      .map((d) => d.id),
  ].filter((id) => doc(id));
  const i = siblings.indexOf(d.topic),
    next = siblings[i + 1],
    prev = siblings[i - 1];
  const file = !!d.graph.ids;
  const body = d.html
    .replace('<!-- diagram -->', '<section id="diagram" class="chart"></section>')
    .replace('<!-- scenarios -->', '<div id="scenarios"></div>')
    .replace('<!-- evidence -->', table(file ? depOf(d) : d.graph.edges));
  const related = [...new Set([file ? d.topic : d.topic + '-files', ...d.related])].filter((k) => doc(k));
  main.innerHTML = `${nav()}<div class="reading"><article>
 <div class="crumb"><a href="#/home">首页</a>${ico('ChevronRight', 14)}<a href="#/catalog">${d.group}</a><span class="chip">${d.diagramId}</span>
 <div>${stars(d) + btn('copy', 'Link2', '复制链接') + btn('focus', 'PanelLeft', '专注阅读') + btn('toc', 'List', '页内目录')}</div></div>
 ${intro.includes(d.id) ? trail() : `<div class="tabs"><a href="${read(d.topic)}" class="${!file ? 'on' : ''}">${ico('BookOpen')}专题解读</a>${doc(d.topic + '-files') ? '<a class="' + (file ? 'on' : '') + '" href="' + read(d.topic + '-files') + '">' + ico('Network') + '文件依赖</a>' : ''}<a href="#/cases">${ico('GitBranch')}情境对照</a></div>`}
 ${topicFlows(d.topic)}<section class="prose">${body}</section><details class="metadata"><summary>本页审阅范围与刷新条件</summary>
 <p>${d.truthKind} · ${d.reviewDepth} · ${d.verifiedAt}</p><p>文件基线　${data.baselineCommit}</p><p>SHA-256　${d.sourceFingerprint}</p>
 <p>重新审阅　${d.refreshTriggers.join('、')}</p><p>合同与配置　${d.schemaPaths.join('、') || '见源码中的内联类型与参数'}</p>
 <p>正典　${d.file}</p></details>
 <div class="related"><h3>继续阅读</h3>${related.map((k) => `<a href="${read(k)}">${doc(k)!.title}${ico('ArrowUpRight', 14)}</a>`).join('')}</div>
 <div class="pager">${prev ? `<a href="${jump(prev)}">${ico('ArrowLeft')} ${doc(prev)?.title}</a>` : '<span></span>'}${next ? `<a href="${jump(next)}">${doc(next)?.title} ${ico('ArrowRight')}</a>` : '<a href="#/home">回到首页</a>'}</div>
 </article><div class="toc"></div></div>`;
  scenario(d);
  const titles = $$('article h1, .prose h2,#diagram,#proof,.case,.related');
  $('.toc').innerHTML =
    '<small>本页内容</small>' +
    titles
      .map((el, i) => {
        el.id ||= 'title-' + i;
        return `<a href="${read(d.id)}?at=${el.id}">${el.id === 'diagram' ? d.viewType : el.id === 'proof' ? '源码与测试证据' : el.matches('.case') ? $('h3', el)?.innerText || '情境对照' : el.matches('.related') ? '继续阅读' : i ? el.innerText : '问题与结论'}</a>`;
      })
      .join('');
  const currentLink = $('aside .current');
  if (currentLink && currentLink.offsetTop > innerHeight - 180) {
    $('aside').scrollTop = currentLink.offsetTop - 180;
  }
  chart = canvas($('#diagram'), d);
}
function filePage() {
  const f = path;
  const v = data.files[f],
    defs = v?.defs || [],
    edges = data.edges.filter((e) => e.from === f || e.to === f);
  const count = edges.filter((e) => e.from === f).length;
  const refs = chapters().flatMap((d) =>
    d.graph.edges
      .filter((e) => e.refs.some((r) => r.path === f) || e.test?.path === f)
      .map((e) => ({ e, d })),
  );
  main.innerHTML = `<div class="constrained library"><div class="crumb"><a href="#/index">文件索引</a>${ico('ChevronRight')} ${kind(f)} <div>${btn('copy', 'Link2', '复制文件链接')}</div></div>
 <h1>${esc(base(f))}</h1><code>${esc(f)}</code><p>${count} 处导入 · ${edges.length - count} 处被引用　${v ? v.lines + ' 行源码' : '仅展示主仓库可见的边界'}</p>
 <section id="diagram" class="chart"></section>
 <h2>业务证据</h2><div class="table">${refs.map(({ e, d }) => `<a href="${read(d.id)}?ev=${e.id}"><code>${e.id}</code><span>${d.title} · ${e.label}</span><small>${e.coverage}</small></a>`).join('') || '<p>此文件仅做静态索引，没有绑定业务断言。</p>'}</div>
 ${table(edges)}
 <h2>定义与导出</h2><div class="table">${defs.map((m) => `<a href="#/source?path=${encodeURIComponent(f)}&line=${m.line}&end=${m.line}&symbol=${encodeURIComponent(m.name)}&from=${encodeURIComponent(location.hash)}"><code>L${m.line}</code><span>${esc(m.name)}</span><small>${m.exported ? 'export · ' : ''}${m.kind}</small></a>`).join('') || '<p>无宿主侧声明</p>'}</div></div>`;
  chart = canvas($('#diagram'), null, f);
}
function entrypoints() {
  const n = data.entries.filter((e) => e.kind === 'CLI').length;
  main.innerHTML = `<div class="constrained library"><p class="eyebrow">PUBLIC SURFACE</p><h1>命令与路由</h1>
 <p>${n} 个带 action 的命令 · ${data.entries.length - n} 个 HTTP 方法与路径。来源为 CLI 声明与已挂载的 Express 路由。这里只做静态导航，包含返回退役提示的端点，不会执行命令或发送请求。</p>
 <input class="big" type="search" placeholder="搜索命令、选项、路径或校验器" aria-label="检索入口">
 <div class="table" id="entry-list"></div></div>`;
  const input = $<HTMLInputElement>('input.big');
  input.value = hash().get('q') || '';
  const render = () => {
    $('#entry-list').innerHTML =
      data.entries
        .filter((e) => JSON.stringify(e).toLowerCase().includes(input.value.toLowerCase()))
        .map(
          (e) =>
            `<a data-entry="${e.id}" href="${entryLink(e)}"><em>${e.kind}</em><span><b>${esc(e.path)}</b><br><small>${esc(e.file)} · L${e.line}${e.mount ? '　挂载于 HttpServer.ts L' + e.mount : ''}${e.args.length ? '<br>' + esc(e.args.join('　')) : ''}</small></span><small>${e.id} ↗</small></a>`,
        )
        .join('') || '没有匹配入口';
  };
  input.oninput = render;
  render();
}
function index() {
  const fs = Object.keys(data.files);
  main.innerHTML = `<div class="constrained library"><p class="eyebrow">SOURCE INDEX</p><h1>全局源码索引</h1>
 <p><a href="#/entrypoints">命令与路由索引 ↗</a>　${fs.length} 个代码文件 · ${data.edges.length} 处字面量引用 · 含构建与测试。点击路径探索直接邻居，继续点选文件可跨专题浏览。</p>
 <div class="index-tools"><input class="big" aria-label="文件检索" placeholder="路径、符号、包名或 I- 编号" type="search"><select aria-label="文件类别"><option value="">全部职责</option>${[...new Set(fs.map(kind))].map((s) => '<option>' + s + '</option>').join('')}</select></div>
 <details><summary>解析边界 · ${data.gaps.length} 处无跟踪源码，${data.other.length} 处运行时取值</summary>${data.edges
   .filter((e) => data.gaps.includes(e.id))
   .map((e) => locationLink(e.from, e.line) + ' → ' + esc(e.spec) + '<br>')
   .join(
     '',
   )}${data.other.map((o) => locationLink(o.f, o.line) + ' → ' + esc(o.expr) + '<br>').join('')}</details>
 <div class="table" id="file-list"></div></div>`;
  const input = $<HTMLInputElement>('input.big'),
    sel = $<HTMLSelectElement>('select');
  input.value = hash().get('q') || '';
  const totals = new Map<string, number>();
  for (const e of data.edges) {
    for (const k of [e.from, e.to]) {
      totals.set(k, (totals.get(k) || 0) + 1);
    }
  }
  const render = () => {
    const q = input.value.toLowerCase();
    const list = [...new Set([...fs, ...(q ? data.edges.map((e) => e.to) : [])])].filter(
      (f) =>
        (!sel.value || kind(f) === sel.value) &&
        (f.toLowerCase().includes(q) ||
          data.files[f]?.defs.some((m) => m.name.toLowerCase().includes(q)) ||
          (q.startsWith('i-') && data.edges.some((e) => e.from === f && e.id.toLowerCase().includes(q)))),
    );
    $('#file-list').innerHTML =
      list
        .map(
          (f) =>
            `<a href="${browse(f)}"><em>${kind(f)}</em><span>${esc(f)}</span><small>${totals.get(f) || 0} 处引用</small></a>`,
        )
        .join('') || '没有匹配文件';
  };
  input.oninput = sel.onchange = render;
  render();
}
function modal(mode: string) {
  const targeted = mode === 'flow-search',
    search = mode === 'search' || targeted,
    book = mode === 'book';
  dialog.innerHTML = `<div class="actions"><h3>${targeted ? '搜索业务推演' : search ? '搜索图谱' : book ? '我的收藏' : '图谱导航'}</h3>${btn('close', 'X', '关闭')}</div>
 ${search ? '<input type="search" class="big" aria-label="搜索全文" placeholder="问题、代码符号、情境或证据编号">' : ''}<div id="hits"></div>`;
  const input = $<HTMLInputElement>('input', dialog);
  const hit = (url: string, k: string, t: string) => `<a href="${esc(url)}"><em>${k}</em>${esc(t)}</a>`;
  const render = () => {
    const q = input?.value.trim().toLowerCase() || '',
      match = (t: string) => t.toLowerCase().includes(q);
    const decks = data.docs.filter((d) =>
      book
        ? starred().has(d.id)
        : !q
          ? !d.graph.ids
          : match(d.id + d.title + d.html + JSON.stringify(d.graph.cases)),
    );
    const found = q
      ? chapters()
          .flatMap((d) =>
            d.graph.edges
              .filter((e) => match(e.id + e.label + e.desc + e.refs.map((r) => r.symbol.name).join(' ')))
              .map((e) => hit(read(d.id) + '?ev=' + e.id, e.id, d.title + ' · ' + e.label)),
          )
          .slice(0, 32)
      : [];
    const paths = q
      ? Object.entries(data.files)
          .filter(([s, v]) => match(s) || v.defs.some((m) => match(m.name)))
          .slice(0, 28)
          .map(([f]) => hit(browse(f), '文件', f))
      : [];
    const surface = q
      ? data.entries
          .filter((e) => match(e.path + ' ' + e.id + ' ' + e.args.join(' ')))
          .slice(0, 12)
          .map((e) => hit(entryLink(e), e.kind, e.path))
      : [];
    const more = q
      ? data.edges
          .filter((e) => match(e.id))
          .slice(0, 25)
          .map((e) => hit(browse(e.from) + '&ev=' + e.id, e.id, e.from + ' → ' + e.to))
      : [];
    const base =
      book || q
        ? ''
        : [
            ['home', '图谱首页'],
            ['catalog', '专题目录'],
            ['index', '文件索引'],
            ['entrypoints', '命令与路由'],
            ['cases', '情境对照'],
            ['flows', '业务推演'],
            ['ledger', '审阅台账'],
          ]
            .map(([k, n]) => hit('#/' + k, '导航', n))
            .join('');
    const matches = !book && (targeted || q) ? flowHits(q, hit) : [];
    if (targeted) {
      $('#hits').innerHTML = matches.join('') || '<p>未找到推演，可搜索字段或证据编号。</p>';
      return;
    }
    $('#hits').innerHTML =
      base +
        [
          ...found.filter((s) => q.startsWith('e-')),
          ...more,
          ...matches,
          ...decks.map((d) => hit(read(d.id), d.diagramId, d.question)),
          ...surface,
          ...paths,
          ...found.filter((s) => !q.startsWith('e-')),
        ].join('') ||
      '<p>' + (book ? '打开文档，点击右上角书签收藏本页。' : '没有匹配项，请缩短关键词。') + '</p>';
  };
  if (input) {
    input.oninput = render;
    input.onkeydown = (e) => {
      if (e.key === 'Enter') {
        $('#hits a')?.click();
      }
    };
  }
  render();
  dialog.showModal();
  input?.focus();
}
let positions = new Map<string, number>();
function navigate() {
  const [dest, id = ''] = location.hash.split('?')[0].slice(2).split('/');
  page = dest || 'home';
  if (page === 'flows' && canonicalFlow() !== location.hash) {
    history.replaceState(null, '', canonicalFlow());
  }
  path = hash().get('path') || '';
  const key = JSON.stringify([
      page,
      id,
      path,
      page === 'source' || page === 'entry' || page === 'flows' ? location.hash : hash().get('flow'),
    ]),
    changed = key !== last,
    oldPosition = positionKey;
  positionKey = location.hash;
  if (oldPosition) {
    positions.set(oldPosition, window.scrollY);
  }
  if (!changed && oldPosition.includes('ev=') && !hash().has('ev') && $('#proof')) {
    $<HTMLDetailsElement>('#proof').open = false;
    $('#detail').innerHTML = '';
  }
  if (changed) {
    chart?.destroy();
    chart = undefined;
    selection = doc(id);
    document.body.classList.remove('focus', 'toc-on');
    if (dialog.open) {
      dialog.close();
    }
    last = key;
    top();
    if (page === 'flows') {
      renderFlows(main, positions.get(positionKey), oldPosition.startsWith('#/flows'));
      return;
    }
    if (page === 'doc' && selection) {
      article(selection);
    } else if (page === 'catalog' || page === 'ledger') {
      catalog(page === 'ledger');
    } else if (page === 'entry') {
      renderEntry(main, id);
      wireFlowEvidence(main, id);
    } else if (page === 'source') {
      renderSource(main);
      wireFlowEvidence(main, '');
    } else if (page === 'index') {
      index();
    } else if (page === 'entrypoints') {
      entrypoints();
    } else if (page === 'file' && path && (data.files[path] || data.edges.some((e) => e.to === path))) {
      filePage();
    } else if (page === 'cases') {
      cases();
    } else if (page === 'home') {
      home();
    } else {
      main.innerHTML = '<div class="library constrained">未找到页面。<a href="#/home">返回首页</a></div>';
    }
    if (page !== 'entry' && page !== 'source') {
      document.title = (selection?.title || '架构与代码图谱') + ' · Alembic';
    } else {
      $('h1', main)?.focus({ preventScroll: true });
    }
    window.scrollTo(0, 0);
  } else if (selection) {
    scenario(selection);
    if (!hash().has('ev') && !hash().has('case') && oldPosition.includes('case=')) {
      chart?.syncChoice();
    }
  } else if (page === 'entrypoints') {
    entrypoints();
  }
  document.body.classList.remove('toc-on');
  const q = hash(),
    ev = q.get('ev'),
    at = q.get('at') || (q.get('case') ? 'case-' + q.get('case') : '');
  const restore = positions.get(positionKey);
  const visit = () => {
    if (positionKey !== location.hash) {
      return;
    }
    const pick = activeCase(selection, q);
    if (q.get('view') === 'graph' && chart && (ev || pick)) {
      chart.bring(ev || pick!.evidence);
    } else if (ev) {
      showProof(ev);
    } else if (pick && chart) {
      chart.syncChoice();
      const panel = document.getElementById('case-' + q.get('case'));
      if (panel) {
        const button = panel.querySelector<HTMLElement>('.options .selected');
        button?.focus({ preventScroll: true });
        if (restore != null) {
          window.scrollTo(0, restore);
        } else {
          panel.scrollIntoView({ block: 'start' });
        }
      }
    } else if (restore != null) {
      window.scrollTo(0, restore);
    } else if (at) {
      document.getElementById(at)?.scrollIntoView({ block: 'start' });
    }
  };
  if ((ev || at || restore || q.get('view')) && chart && $('#diagram').dataset.ready === 'no') {
    const observer = new MutationObserver(() => {
      observer.disconnect();
      requestAnimationFrame(visit);
    });
    observer.observe($('#diagram'), { attributes: true, attributeFilter: ['data-ready'] });
  } else {
    requestAnimationFrame(visit);
  }
}
document.addEventListener('click', (e) => {
  const node = (e.target as Element).closest<HTMLElement>('button,a,dialog');
  if (!node) {
    return;
  }
  const a = node.dataset;
  if (node === dialog && e.target === dialog) {
    dialog.close();
  }
  if (node.tagName === 'A' && dialog.open) {
    dialog.close();
  }
  if (a.url) {
    copy(location.href.split('#')[0] + a.url);
  }
  if (a.proof) {
    const target = param({ ev: a.proof, view: '', at: '' });
    if (target === location.hash) {
      showProof(a.proof);
    } else {
      go(target);
    }
  }
  if (a.symbol) {
    modal('search');
  }
  if (a.symbol) {
    const input = $<HTMLInputElement>('input', dialog);
    input.value = a.symbol;
    input.dispatchEvent(new Event('input'));
  }
  if (a.filter) {
    filter = a.filter;
    cards();
  }
  switch (a.act) {
    case 'copy':
      copy();
      break;
    case 'theme': {
      const t = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      save('theme', t);
      document.documentElement.dataset.theme = t;
      top();
      break;
    }
    case 'flow-search':
    case 'search':
    case 'book':
    case 'menu':
      modal(a.act);
      break;
    case 'star': {
      if (!selection) {
        return;
      }
      const list = starred();
      if (list.has(selection.id)) {
        list.delete(selection.id);
      } else {
        list.add(selection.id);
      }
      save('stars', [...list].join(','));
      node.classList.toggle('saved', list.has(selection.id));
      info(list.has(selection.id) ? '已收藏' : '已取消收藏');
      break;
    }
    case 'toc':
      document.body.classList.toggle('toc-on');
      break;
    case 'focus':
      document.body.classList.toggle('focus');
      window.dispatchEvent(new Event('resize'));
      break;
    case 'close':
      dialog.close();
      break;
    case 'grid':
    case 'rows':
      save('view', a.act);
      cards();
      break;
    case 'backGraph': {
      const id = hash().get('ev');
      if (id) {
        const url = param({ view: 'graph', at: 'diagram' });
        if (url === location.hash) {
          chart?.bring(id);
        } else {
          go(url);
        }
      }
      break;
    }
  }
});
document.addEventListener(
  'evidence',
  (ev) => {
    if (hash().get('ev') === (ev as CustomEvent).detail) {
      showProof(hash().get('ev')!);
    }
  },
  true,
);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !e.isComposing) {
    // Chrome 会先清空 search 输入框。弹窗打开时一次 Esc 就应返回刚才的推演或图。
    if (dialog.open) {
      e.preventDefault();
      dialog.close();
      return;
    }
    document.body.classList.remove('toc-on');
  }
  if (
    ((e.metaKey || e.ctrlKey) && e.key === 'k') ||
    (e.key === '/' && !(e.target as Element).matches('input,textarea'))
  ) {
    e.preventDefault();
    modal(page === 'flows' ? 'flow-search' : 'search');
  }
});
history.scrollRestoration = 'manual';
document.documentElement.dataset.theme = store('theme') || 'dark';
fetch('./atlas.json')
  .then((r) => r.json())
  .then((obj) => {
    Object.assign(data, obj);
    window.addEventListener('hashchange', navigate);
    navigate();
  })
  .catch((err) => {
    console.error(err);
    main.innerText = '图谱未能加载，请通过本地阅读器打开并检查构建。';
  });
