import { activeCase, caseEvidence } from './model';
import {
  $,
  $$,
  btn,
  base,
  esc,
  data,
  go,
  hash,
  ico,
  param,
  kind,
  browse,
  tint,
  palette,
  depOf,
  info,
  type Dep,
  type Doc,
} from './model';
import type { ElkNode, ElkExtendedEdge, ElkPoint } from 'elkjs';
declare const ELK: new () => { layout: (o: ElkNode) => Promise<ElkNode> };
type Box = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  code: string;
  color: string;
  part?: string;
};
type Link = {
  id: string;
  from: string;
  to: string;
  label: string;
  points: ElkPoint[];
  x: number;
  y: number;
  more?: Dep[];
};
type Layout = { nodes: Box[]; edges: Link[]; width: number; height: number };
const uniq = (a: string[]) => Array.from(new Set(a));
const engine = new ELK();
const controls =
  btn('minus', 'ZoomOut', '缩小') +
  btn('plus', 'ZoomIn', '放大') +
  btn('fit', 'Focus', '适配') +
  btn('layout', 'RefreshCw', '重新布局') +
  btn('reset', 'History', '恢复入口视图') +
  btn('full', 'Maximize', '全屏');
function arrow(points: ElkPoint[]) {
  return 'M' + points.map((p) => p.x + ',' + p.y).join(' L');
}
function words(s: string, w: number) {
  const chars = Array.from(s),
    total = chars.reduce(
      (n, c) => n + (/[\u3000-\uffff]/.test(c) ? 15.5 : /[MW@]/.test(c) ? 13 : /[il.]/.test(c) ? 4 : 8.6),
      0,
    );
  if (total <= w) {
    return [s];
  }
  const cuts = chars
    .map((c, i) => i)
    .filter(
      (i) =>
        i >= chars.length * 0.31 &&
        i <= chars.length * 0.69 &&
        (/[A-Z]/.test(chars[i]) || /[-./_]/.test(chars[i - 1])),
    );
  const mid =
    cuts.sort((a, b) => Math.abs(a - chars.length / 2) - Math.abs(b - chars.length / 2))[0] ||
    Math.ceil(chars.length / 2);
  return [chars.slice(0, mid).join(''), chars.slice(mid).join('')];
}
function txt(s: string, x: number, y: number, width: number, size = 15) {
  const rows = words(s, width);
  return rows
    .map((r, i) => {
      const long = r.length > width / 8.9 && !/[\u4e00-\u9fff]/.test(r);
      return `<text text-anchor="middle" font-size="${size}" x="${x}" y="${y + (i - (rows.length - 1) / 2) * 18 + 5}" ${long ? 'textLength="' + width + '" lengthAdjust="spacingAndGlyphs"' : ''}>${esc(r)}</text>`;
    })
    .join('');
}
// 多个分支汇向相同终态时，允许图源指定端点与折线，防止把接近的箭头读成串行步骤。
// 只从业务图取节点、方向与文字。路由几何在结构检查中逐条校对。
function planned(d: Doc): Layout {
  const plan = d.graph.plan!;
  const nodes = d.graph.nodes.map((n, i) => {
    const [x, y] = plan.nodes[n.name];
    return { id: n.name, code: n.evidence, x, y, width: 162, height: 54, color: palette[i % 7] };
  });
  const edges = d.graph.edges.map((e) => {
    const r = plan.routes[e.id];
    return { ...e, x: r.label[0], y: r.label[1], points: r.points.map(([x, y]) => ({ x, y })) };
  });
  return { width: plan.width, height: plan.height, nodes, edges };
}
function timeline(d: Doc): Layout {
  const n = d.graph.nodes.length,
    step = Math.max(156, Math.min(221, 820 / (n - 1))),
    width = (n - 1) * step + 170;
  const nodes = d.graph.nodes.map((a, i) => ({
    id: a.name,
    x: 18 + i * step,
    y: 22,
    width: 134,
    height: 46,
    code: a.evidence,
    color: palette[i % 7],
  }));
  const X = (s: string) => nodes.find((b) => b.id === s)!.x + 67;
  const edges = d.graph.edges.map((e, i) => {
    const a = X(e.from),
      b = X(e.to),
      y = 124 + i * 77;
    return {
      id: e.id,
      from: e.from,
      to: e.to,
      label: e.label,
      points: [
        { x: a, y },
        { x: b - Math.sign(b - a) * 2, y },
      ],
      x: (a + b) / 2,
      y: y - 21,
    };
  });
  return { width, height: edges.length * 77 + 98, nodes, edges };
}
async function layered(
  ids: string[],
  links: Link[],
  file: boolean,
  doc: Doc | null,
  vertical = false,
  compact = false,
): Promise<Layout> {
  const short = (id: string) => 'n' + ids.indexOf(id);
  const dense = !file && doc?.graph.compact;
  const w = (s: string) =>
    file ? Math.max(190, Math.min(258, base(s).length * 4.6 + 23)) : dense ? 144 : 168;
  const down = file ? vertical : !doc?.graph.right;
  const input: ElkNode = {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': down ? 'DOWN' : 'RIGHT',
      'elk.spacing.nodeNode': compact || dense ? '38' : '54',
      'elk.layered.spacing.nodeNodeBetweenLayers': file ? (compact ? '55' : '92') : '54',
      'elk.edgeRouting': 'ORTHOGONAL',
      'elk.layered.nodePlacement.strategy': doc?.graph.placement || 'NETWORK_SIMPLEX',
      // 个别多入口图共用局部走线。每个导入方向仍有独立路径、编号和键盘焦点。
      'elk.layered.considerModelOrder.strategy':
        doc?.graph.order || (file && doc?.graph.fileRouting ? 'NONE' : 'NODES_AND_EDGES'),
      'elk.layered.mergeEdges': file && doc?.graph.fileRouting === 'shared-trunks' ? 'true' : 'false',
      'elk.padding': '[top=28,left=28,bottom=28,right=28]',
    },
    children: ids.map((s) => ({ id: short(s), width: w(s), height: file ? 64 : 58 })),
    edges: links.map(
      (r, i): ElkExtendedEdge => ({
        id: 'l' + i,
        sources: [short(r.from)],
        targets: [short(r.to)],
        labels: file ? [] : [{ text: r.label, width: Math.min(185, r.label.length * 15 + 20), height: 28 }],
      }),
    ),
  };
  const out = await engine.layout(input);
  const nodes = out.children!.map((a) => {
    const i = +a.id.slice(1),
      id = ids[i];
    return {
      id,
      x: a.x!,
      y: a.y!,
      width: a.width!,
      height: a.height!,
      code: file ? '' : doc!.graph.nodes.find((n) => n.name === id)!.evidence,
      color: file ? tint(id) : palette[i % 7],
    };
  });
  const edges = (out.edges || []).map((e) => {
    const s = e.sections![0],
      l = e.labels?.[0],
      r = links[+e.id.slice(1)];
    const points = [s.startPoint, ...(s.bendPoints || []), s.endPoint];
    const m = Math.floor(points.length / 2),
      a = points[m - 1],
      b = points[m];
    return { ...r, points, x: l ? l.x! + l.width! / 2 : (a.x + b.x) / 2, y: l ? l.y! + 14 : (a.y + b.y) / 2 };
  });
  return { width: out.width!, height: out.height!, nodes, edges };
}
function bundle(dep: Dep[]) {
  const map = new Map<string, Link>();
  for (const e of dep) {
    const k = e.from + '|' + e.to;
    if (!map.has(k)) {
      map.set(k, { id: e.id, from: e.from, to: e.to, label: e.style, x: 0, y: 0, points: [], more: [] });
    }
    map.get(k)!.more!.push(e);
  }
  // 同向边可能同时包含类型和运行时导入。按全部声明汇总，不能取第一条推断其余声明。
  for (const wire of map.values()) {
    const kinds = uniq(wire.more!.map((r) => r.style));
    if (kinds.length > 1) {
      wire.label = wire.more!.every((r) => r.style.includes('类型')) ? '仅类型' : '多类引用';
    }
  }
  return Array.from(map.values());
}
export function canvas(root: HTMLElement, d: Doc | null, center = '') {
  const file = !!center || !!d?.graph.ids,
    seq = d?.viewType.endsWith('时序');
  const legends: Record<string, string> = {
    总体架构: '箭头说明使用或提供的能力，多条分支可以独立工作。',
    对象关系: '按箭头上的动词读对象关系。只有明确给出标识的关系才能据此查找记录。',
    数据流: '箭头表示数据去向。分支是否发生，取决于对应输入条件。',
    函数调用: '箭头从调用者指向被调函数。依赖导入请另看文件图。',
    生命周期: '按箭头上的条件判断可达状态，分支之间没有固定先后。',
    恢复决策: '从起点选择符合实际情况的分支，逐项查看依据。',
    验证决策: '各分支回答不同的验收问题，需要分别查证。',
    运行时序: '从上到下按交接顺序读。点击箭头核对传参与返回结果。',
    检索数据流: '发布时的维护和查询时的检索相互独立。沿查询分支区分引擎返回降级与引擎抛错。',
    发布决策: '单条与批量属于不同请求。分支表示响应条件，不能串读为同一条目的连续状态。',
    验收路径: '分别核对正文、检索与规则结果。相邻测试可验证局部行为，不能拼接成一次生产记录。',
    教学时序: '按教学步骤演示不同入口的交接。每步独立查证，未记录真实运行。',
  };
  const wide = file ? false : window.matchMedia('(min-width: 901px)').matches;
  const all = file ? (center ? data.edges : depOf(d!)) : [];
  const anchors = center ? [center] : file ? d!.graph.selected : [];
  let selected = '',
    mode = file
      ? ['相邻', '上游', '下游', '全图'].includes(hash().get('mode') || '')
        ? hash().get('mode')!
        : '入口概览'
      : '',
    active = '',
    step = -1,
    list = !file && ((!!seq && !wide) || innerWidth < 560);
  let graph: Layout,
    zoom = 1,
    round = 0,
    vertical = false,
    focus = center || anchors[0] || '',
    expanded = false;
  const current = () => caseEvidence(d!.graph.edges[step], d!);
  const nav = file
    ? `<div class="lookup"><input type="search" placeholder="文件、路径、符号或编号" aria-label="搜索依赖"><div class="matches"></div></div><div class="modes">${['入口概览', '全图', '相邻', '上游', '下游'].map((v) => ' <button data-mode="' + v + '">' + v + '</button>').join('')}</div>`
    : `<b>${ico(seq ? 'Route' : 'Workflow')}${d!.viewType}</b>${btn('list', 'List', '步骤列表', true)}<button data-act="play" class="teal">${ico('GitBranch')}分步讲解</button>`;
  root.innerHTML = `<div class="chart-head"><strong>${ico(file ? 'Network' : 'Waypoints')}${esc(center ? '全量静态依赖 · 按文件展开' : d!.graph.subject)}</strong><small class="amount"></small></div>
 <div class="controls">${nav}<div class="zooms">${controls}</div></div>
 <div class="file-groups"></div><div class="fold-note"></div><div class="trace-note"></div><div class="coach"></div><div class="step-list"></div>
 <div class="port" tabindex="0" aria-label="交互图谱"><div class="surface"></div></div>
 <div class="compact-links"></div><div class="insight"></div><div class="chart-foot"></div>`;
  const port = $('.port', root),
    surface = $('.surface', root),
    coach = $('.coach', root),
    steps = $('.step-list', root),
    insight = $('.insight', root),
    foot = $('.chart-foot', root);
  let team = '',
    localNeighbor = '',
    userScale = false;
  const storageKey = 'atlas-reading-v3:' + data.baselineCommit + ':' + (center || d?.id);
  const saved = () => {
    try {
      return JSON.parse(sessionStorage.getItem(storageKey) || 'null') as {
        zoom: number;
        mode: string;
        focus: string;
        vertical: boolean;
        team: string;
        local: string;
        list: boolean;
        userScale: boolean;
      } | null;
    } catch {
      console.warn('阅读位置无法解析，使用入口概览');
      return null;
    }
  };
  function remember() {
    if (!graph) {
      return;
    }
    try {
      sessionStorage.setItem(
        storageKey,
        JSON.stringify({ zoom, mode, focus, team, local: localNeighbor, vertical, userScale, list }),
      );
    } catch {
      console.warn('浏览器禁止会话存储，本次仅保留内存中的视图');
    }
  }
  const prior = saved();
  if (
    prior &&
    (hash().has('ev') ||
      hash().get('view') === 'graph' ||
      (performance.getEntriesByType('navigation')[0] && location.hash.includes('case=')))
  ) {
    if (file) {
      mode = prior.mode;
      focus = prior.focus;
      team = prior.team;
      localNeighbor = prior.local;
      vertical = prior.vertical;
    }
    if (prior.userScale) {
      zoom = prior.zoom;
      userScale = true;
    }
    if (!file && innerWidth >= 560) {
      list = prior.list;
    }
  }
  const bucket = (f: string): string => {
    if (f.startsWith('node:')) {
      return 'Node 内置';
    }
    if (f.startsWith('@alembic/')) {
      return '工作区包';
    }
    if (!data.files[f]) {
      return kind(f);
    }
    if (/\/(Bootstrap|ServiceContainer|GenerateWorkflow)\.ts$/.test(f)) {
      return '启动与分派';
    }
    if (/\/(daemon|project-scope)\//.test(f)) {
      return '项目与进程';
    }
    if (f.includes('/recipe-pipeline/')) {
      return '知识生产';
    }
    if (f.includes('/injection/')) {
      return '装配';
    }
    return kind(f);
  };
  function files() {
    const pool = center ? all.filter((e) => e.from === focus || e.to === focus) : all;
    const whole = center ? uniq([focus, ...pool.flatMap((e) => [e.from, e.to])]) : anchors;
    const neighbors = whole.filter(
      (s) =>
        s !== focus && pool.some((e) => (e.from === focus && e.to === s) || (e.to === focus && e.from === s)),
    );
    const byRole = new Map<string, string[]>();
    for (const n of neighbors) {
      const k = bucket(n);
      if (!byRole.has(k)) {
        byRole.set(k, []);
      }
      byRole.get(k)!.push(n);
    }
    const local = innerWidth <= 560;
    let ids = whole;
    const groups = $('.file-groups', root),
      options = $('.compact-links', root);
    groups.innerHTML = '';
    options.innerHTML = '';
    if (mode === '入口概览' && neighbors.length) {
      // 同一文件的所有声明仍存在于证据表。入口图优先保留真实调用最多的宿主成员。
      if (center && neighbors.length > 6) {
        if (!byRole.has(team)) {
          team = byRole.has('启动与分派')
            ? '启动与分派'
            : [...byRole].sort(
                (a, b) =>
                  Number(!data.files[a[1][0]]) - Number(!data.files[b[1][0]]) || b[1].length - a[1].length,
              )[0][0];
        }
        groups.innerHTML = `<div class="class-tabs">${[...byRole]
          .sort(([k]) => (k === '启动与分派' ? -1 : 0))
          .map(
            ([k, m]) =>
              `<button type="button" class="${k === team ? 'on' : ''}" data-team="${esc(k)}">${esc(k)} <small>${m.length}</small></button>`,
          )
          .join('')}</div>`;
      }
      const ranked = (byRole.get(team) || neighbors).slice();
      if (!team) {
        ranked.sort(
          (a, b) =>
            Number(!data.files[a]) - Number(!data.files[b]) ||
            Number(!pool.some((e) => e.from === focus && e.to === a && !e.style.includes('类型'))) -
              Number(!pool.some((e) => e.from === focus && e.to === b && !e.style.includes('类型'))),
        );
      }
      const pick = ranked.includes(localNeighbor) ? localNeighbor : ranked[0];
      if (local) {
        ids = [focus, pick];
      } else {
        const limit = center ? 6 : 5;
        ids = [
          focus,
          ...(localNeighbor && ranked.includes(localNeighbor)
            ? [localNeighbor, ...ranked.filter((s) => s !== localNeighbor)]
            : ranked
          ).slice(0, limit),
        ];
      }
      if (local || ranked.length > ids.length - 1) {
        options.innerHTML = `<details ${local ? 'open' : ''}><summary>逐条查看 · ${ranked.length} 个相邻文件</summary><div>${ranked
          .map((s) => {
            const rows = pool.filter(
              (e) => (e.from === focus && e.to === s) || (e.to === focus && e.from === s),
            );
            return `<button class="${ids.includes(s) ? 'on' : ''}" data-neighbor="${esc(s)}">${rows.some((e) => e.from === focus) ? '→' : '←'} ${esc(base(s))}<small>${rows.length} 处</small></button>`;
          })
          .join('')}</div></details>`;
      }
    } else if (mode === '上游' || mode === '下游' || mode === '相邻') {
      ids = uniq([
        focus,
        ...pool
          .filter((e) => (mode !== '下游' && e.to === focus) || (mode !== '上游' && e.from === focus))
          .flatMap((e) => [e.from, e.to]),
      ]);
    }
    const connected = pool.filter((e) => ids.includes(e.from) && ids.includes(e.to));
    const hidden = whole.length - ids.length;
    $('.amount', root).textContent = ids.length + ' 个节点 · ' + connected.length + ' 处引用';
    foot.innerHTML = `<div class="legend">${uniq(ids.map(kind))
      .map((k) => '<span style="--dot:' + tint(ids.find((i) => kind(i) === k)!) + '">' + k + '</span>')
      .join('')}</div>
     <small>导入方 → 被引用方 · 虚线仅类型 · 拖动平移 · Ctrl / ⌘ + 滚轮缩放</small>`;
    const reveal = $('.fold-note', root);
    reveal.innerHTML = hidden
      ? `<span>已折叠 ${hidden} 个节点、${pool.length - connected.length} 处引用</span><button data-mode="全图">展开全图 ${ico('ChevronRight', 14)}</button>`
      : center
        ? '当前文件的全部直接关系'
        : d?.graph.fileRouting
          ? '局部共线 · 同向引用合并，可查每个编号'
          : '同向引用合并 · 点击查看各处调用与绑定';
    return { ids, links: bundle(connected) };
  }

  function highlight() {
    const e = graph.edges.find((l) => l.id === active || l.more?.some((m) => m.id === active));
    // 共用折线时让选中的路径显示在其他边之上，节点仍处于最前层。
    if (file) {
      for (const w of graph.edges) {
        const label = $('.wire[data-edge="' + w.id + '"] .hidden-label text', surface);
        if (label) {
          label.textContent = w.more?.find((m) => m.id === active)?.style || w.label;
        }
      }
    }
    if (file && e) {
      const activeWire = $('.wire[data-edge="' + e.id + '"]', surface);
      if (activeWire) {
        $('.map-svg', surface).insertBefore(activeWire, $('.vertex', surface));
      }
    }
    const condition = activeCase(d || undefined);
    const choice = condition?.evidence === active ? condition : undefined;
    const overlay = $('.trace-note', root);
    root.dataset.current = active;
    root.dataset.trace = choice?.trace.join(' ') || '';
    if (!file) {
      overlay.innerHTML = choice
        ? `<div><b>${esc(choice.name)}</b><span>${esc(choice.pathLabel.join(' → '))}${choice.halt ? ' · ' + esc(choice.halt) : ''}</span></div><button data-ev="${active}">${esc(active)} · ${esc(choice.coverage)} ↗</button>`
        : '';
      // 被拒绝的请求在判断处截止。保留原图的其他边和编号，但不点亮没有到达的节点。
      for (const [i, wire] of graph.edges.entries()) {
        const el = $('.wire[data-edge="' + wire.id + '"]', surface);
        if (!el) {
          continue;
        }
        const target = e === wire ? choice : undefined;
        const label = target?.label || wire.label;
        const endpoint = target?.halt || wire.to;
        const text = $('text', el);
        text.textContent = (seq ? String(i + 1).padStart(2, '0') + '  ' : '') + label;
        const box = $('rect', el);
        const len = Math.max(36, text.textContent.length * 14 + 12);
        box.setAttribute('width', String(len));
        box.setAttribute('x', String(-len / 2));
        el.setAttribute('aria-label', wire.from + ' → ' + endpoint + ' ' + label);
        $('title', el).textContent = wire.from + ' → ' + endpoint + ' · ' + label;
        const path = $('.path', el);
        path.setAttribute(
          'marker-end',
          target?.halt
            ? 'url(#stop-arrow)'
            : e === wire
              ? 'url(#selected-arrow)'
              : choice?.trace.includes(wire.id)
                ? 'url(#flow-arrow)'
                : 'url(#arrow)',
        );
        el.classList.toggle('halted', !!target?.halt);
        const row = $('[data-step="' + i + '"]', steps);
        if (row) {
          row.classList.toggle('on', e === wire);
          row.classList.toggle('on-route', !!choice?.trace.includes(wire.id));
          const result = target ? caseEvidence(d!.graph.edges[i], d!) : d!.graph.edges[i];
          row.innerHTML = `<small>${String(i + 1).padStart(2, '0')}</small><span><small>${esc(wire.from)} → ${esc(endpoint)}</small><b>${esc(label)}</b>${esc(result.desc)}</span><code>${wire.id}</code>`;
        }
      }
    }
    const routeLinks = new Set(choice?.trace || []);
    const routeNodes = new Set(
      graph.edges
        .filter((w) => routeLinks.has(w.id))
        .flatMap((w) => (w === e && choice?.halt ? [w.from] : [w.from, w.to])),
    );
    const near = graph.edges
      .filter((l) => l.from === selected || l.to === selected)
      .flatMap((l) => [l.from, l.to]);
    for (const el of $$('.vertex,.wire,.life', surface)) {
      const id = el.dataset.node || '',
        i = el.dataset.edge;
      const matched = i
        ? e
          ? i === e.id
          : graph.edges.some((l) => l.id === i && (l.from === selected || l.to === selected))
        : e
          ? e.from === id || (!choice?.halt && e.to === id)
          : selected === id;
      const inPath = i ? routeLinks.has(i) : routeNodes.has(id);
      el.classList.toggle('on-route', inPath);
      el.classList.toggle('lit', matched);
      el.classList.toggle('selected-wire', !!e && i === e.id);
      el.classList.toggle(
        'faint',
        !!(selected || e) && !matched && !inPath && !(id && !e && near.includes(id)),
      );
    }
  }

  function paint() {
    const { width, height, nodes, edges } = graph;
    const svg = `<svg class="map-svg" viewBox="0 0 ${width} ${height}" role="group" aria-label="${file ? '文件依赖' : d!.viewType}">
  <defs><marker id="arrow" orient="auto" markerWidth="8" markerHeight="8" refX="7" refY="4" markerUnits="userSpaceOnUse"><path d="M0 0L8 4L0 8Z" fill="#96a3c4"/></marker><marker id="selected-arrow" orient="auto" markerWidth="10" markerHeight="10" refX="9" refY="5" markerUnits="userSpaceOnUse"><path d="M0 0L10 5L0 10Z" fill="#beaaff"/></marker><marker id="flow-arrow" orient="auto" markerWidth="10" markerHeight="10" refX="9" refY="5" markerUnits="userSpaceOnUse"><path d="M0 0L10 5L0 10Z" fill="#65e2ce"/></marker><marker id="stop-arrow" orient="auto" markerWidth="17" markerHeight="17" refX="17" refY="8" markerUnits="userSpaceOnUse"><path d="M3 3 L13 13M13 3 L3 13" stroke-width="3" stroke="#ffbd87"/></marker></defs>
  ${seq ? nodes.map((n) => `<path class="life" data-node="${esc(n.id)}" d="M${n.x + n.width / 2} 65 V${height - 14}"/>`).join('') : ''}
  ${edges
    .map((e, i) => {
      // 把选中时显示的类型标签放在线段留白处，共线路径也要避开文件名。
      if (file) {
        const free = (x: number, y: number) =>
          x >= 26 &&
          x <= width - 26 &&
          y >= 12 &&
          y <= height - 12 &&
          !nodes.some(
            (n) => x > n.x - 28 && x < n.x + n.width + 28 && y > n.y - 14 && y < n.y + n.height + 14,
          );
        const options = e.points.slice(1).flatMap((b, j) => {
          const a = e.points[j];
          return [0.5, 0.25, 0.75].map((r) => ({
            x: a.x + (b.x - a.x) * r,
            y: a.y + (b.y - a.y) * r,
            len: Math.abs(b.x - a.x) + Math.abs(b.y - a.y),
          }));
        });
        const spot = options.filter((a) => free(a.x, a.y)).sort((a, b) => b.len - a.len)[0];
        if (spot) {
          e.x = spot.x;
          e.y = spot.y;
        } else if (!free(e.x, e.y)) {
          const offset = [-30, 30, -48, 48, -70, 70].find((dx) => free(e.x + dx, e.y));
          if (offset) {
            e.x += offset;
          }
        }
      }
      const p = arrow(e.points);
      const typeOnly = e.more?.every((r) => r.style.includes('类型'));
      return `<g role="button" tabindex="0" aria-label="${esc(e.from + ' → ' + e.to + ' ' + e.label)}" class="wire" data-edge="${e.id}"><title>${esc(e.from + ' → ' + e.to + ' · ' + e.label)}</title><path class="halo" d="${p}"/><path class="tap" d="${p}"/><path class="path" d="${p}" ${typeOnly ? 'stroke-dasharray="5,4"' : ''} marker-end="url(#arrow)"/>
   <g class="edge-label ${file ? 'hidden-label' : ''}" transform="translate(${e.x} ${e.y})"><rect rx="5" x="${file ? -37 : -Math.min(88, e.label.length * 7 + 16)}" y="-12" width="${file ? 74 : Math.min(176, e.label.length * 14 + 32)}" height="24"/><text text-anchor="middle" y="4">${esc(file ? e.label : (seq ? String(i + 1).padStart(2, '0') + '  ' : '') + e.label)}</text></g></g>`;
    })
    .join('')}
  ${nodes.map((n) => `<g class="vertex" tabindex="0" role="button" aria-label="${esc(n.id)}" data-node="${esc(n.id)}" transform="translate(${n.x} ${n.y})" style="--tone:${n.color}"><title>${esc(n.id)}</title><rect width="${n.width}" height="${n.height}" rx="9"/>${txt(file ? base(n.id) : n.id, n.width / 2, n.height / 2, n.width - 20)}</g>`).join('')}</svg>`;
    surface.innerHTML = svg;
    highlight();
  }
  function scale(z: number, anchor?: { x: number; y: number }) {
    const old = zoom;
    zoom = Math.max(0.13, Math.min(z, 2.8));
    surface.style.width = graph.width * zoom + 'px';
    surface.style.height = graph.height * zoom + 'px';
    if (anchor) {
      port.scrollLeft = ((port.scrollLeft + anchor.x) * zoom) / old - anchor.x;
      port.scrollTop = ((port.scrollTop + anchor.y) * zoom) / old - anchor.y;
    }
    $('[data-act=fit]', root).title = '适配 · ' + Math.round(zoom * 100) + '%';
  }
  function fit(force = false) {
    if (!graph || !root.isConnected || port.hidden) {
      return;
    }
    const h = root.classList.contains('expanded') ? port.clientHeight : Math.min(graph.height, 950);
    const z = Math.min(1, (port.clientWidth - 3) / graph.width, force ? h / graph.height : 1);
    scale(force ? z : Math.max(seq ? 0.83 : 0.86, z));
    port.scrollTop = 0;
    port.scrollLeft = 0;
  }
  function reveal(n: Box) {
    if (n.x * zoom < port.scrollLeft || (n.x + n.width) * zoom > port.scrollLeft + port.clientWidth) {
      port.scrollLeft = (n.x + n.width / 2) * zoom - port.clientWidth / 2;
    }
    if (n.y * zoom < port.scrollTop || (n.y + n.height) * zoom > port.scrollTop + port.clientHeight) {
      port.scrollTop = (n.y + n.height / 2) * zoom - port.clientHeight / 2;
    }
  }
  async function layout() {
    const ticket = ++round;
    root.dataset.ready = 'no';
    let next: Layout;
    if (file) {
      const { ids, links } = files();
      next = await layered(
        ids,
        links,
        true,
        d,
        vertical || (mode === '入口概览' && innerWidth <= 560),
        innerWidth <= 560,
      );
      // 先压缩边距，再比较纵向排版，避免为看全图而缩小文件名。
      if (!center && !vertical && innerWidth > 560 && next.width * 0.88 > port.clientWidth) {
        const compact = await layered(ids, links, true, d, false, true);
        if (compact.width < next.width) {
          next = compact;
        }
        if (next.width * 0.88 > port.clientWidth) {
          const down = await layered(ids, links, true, d, true, true);
          if (down.width < next.width && down.height < 1550) {
            next = down;
          }
        }
      }
      $$('[data-mode]', root).forEach((el) => el.classList.toggle('on', mode === el.dataset.mode));
    } else {
      $('.amount', root).textContent =
        d!.graph.nodes.length + ' 个节点 · ' + d!.graph.edges.length + (seq ? ' 次交接' : ' 条关系');
      foot.textContent = d!.graph.reading || legends[d!.viewType] || '点击节点或箭头查看来源和断言。';
      next = d!.graph.plan
        ? planned(d!)
        : seq
          ? timeline(d!)
          : await layered(
              d!.graph.nodes.map((n) => n.name),
              d!.graph.edges.map((e) => ({ ...e, points: [], x: 0, y: 0 })),
              false,
              d!,
            );
    }
    if (ticket !== round) {
      return;
    }
    graph = next;
    paint();
    if (userScale) {
      scale(zoom);
    } else {
      fit();
    }
    if (!file && !seq && graph.width * 0.86 > port.clientWidth + 5 && !list) {
      list = true;
      showList();
    }
    root.dataset.ready = 'yes';
    if (file && mode === '入口概览') {
      const first = graph.nodes.find((n) => n.id === focus);
      if (first) {
        reveal(first);
      }
    }
    const requested = round === 1 ? hash().get('ev') || activeCase(d || undefined)?.evidence : active;
    if (requested) {
      locate(requested);
    }
  }
  function showList() {
    port.hidden = list;
    root.classList.toggle('listing', list);
    steps.innerHTML = !list
      ? ''
      : d!.graph.edges
          .map(
            (e, i) =>
              `<button data-step="${i}"><small>${String(i + 1).padStart(2, '0')}</small><span><small>${e.from} → ${e.to}</small><b>${e.label}</b>${e.desc}</span><code>${e.id}</code></button>`,
          )
          .join('');
    const b = $('[data-act=list]', root);
    if (b) {
      b.innerHTML = ico('List') + (list ? '查看原图' : '步骤列表');
    }
    if (graph && list) {
      highlight();
    }
    if (graph && !list) {
      if (!userScale) {
        fit();
      } else {
        scale(zoom);
      }
      if (active) {
        locate(active);
      }
    }
  }
  function explain(i: number) {
    if (file || !graph) {
      return;
    }
    root.classList.add('playing');
    step = Math.min(Math.max(0, i), d!.graph.edges.length - 1);
    const r = current();
    active = r.id;
    selected = '';
    coach.innerHTML = `<div class="guidance"><div><b>${step + 1} / ${d!.graph.edges.length}　${r.from} → ${r.to}</b><p>${r.desc}</p></div><div><button data-act="prev" ${step === 0 ? 'disabled' : ''}>上一步</button><button data-act="next" ${step === d!.graph.edges.length - 1 ? 'disabled' : ''}>下一步</button><button data-ev="${active}">${active} ↗</button>${btn('stop', 'X', '结束讲解')}</div></div>`;
    $$('.step-list button', root).forEach((v, j) => v.classList.toggle('on', j === step));
    insight.innerHTML = '';
    highlight();
    const edge = graph.edges.find((e) => e.id === r.id)!;
    if (list) {
      const row = $('[data-step="' + step + '"]', steps);
      steps.scrollTop = row.offsetTop - steps.offsetTop - 5;
    }
    reveal({ x: edge.x - 65, y: edge.y - 20, width: 130, height: 44, id: '', code: '', color: '' });
    if (!expanded && (root.getBoundingClientRect().top < 60 || root.getBoundingClientRect().top > 140)) {
      root.scrollIntoView({ block: 'start' });
    }
  }
  function selectNode(s: string) {
    if (!s) {
      return;
    }
    root.classList.remove('playing');
    active = '';
    selected = s;
    step = -1;
    coach.innerHTML = '';
    const n = graph.nodes.find((b) => b.id === s);
    if (!n) {
      return;
    }
    highlight();
    if (!file) {
      const node = d!.graph.nodes.find((k) => k.name === s)!;
      insight.innerHTML = `<b>${s}</b>　<code>${esc(node.ref.scope || node.ref.symbol.name)} · ${esc(node.ref.path)} L${node.ref.line}</code> <button data-ev="${n.code}">查证 ↗</button>`;
    } else {
      const count = data.edges.filter((e) => e.from === s || e.to === s).length;
      insight.innerHTML = `<span class="chip">${kind(s)}</span> <code>${esc(s)}</code> <a href="${browse(s)}">全库探索 · ${count} ↗</a><div class="links">${all
        .filter((e) => e.from === s || e.to === s)
        .map(
          (e) =>
            `<button data-ev="${e.id}">${e.to === s ? '←' : '→'} ${esc(base(e.to === s ? e.from : e.to))} · L${e.line}</button>`,
        )
        .join('')}</div>`;
    }
    reveal(n);
  }
  function locate(id: string) {
    if (!graph) {
      return;
    }
    if (list) {
      const number = d!.graph.edges.findIndex((e) => e.id === id);
      if (number >= 0) {
        active = id;
        selected = '';
        step = number;
        highlight();
        if (coach.innerHTML) {
          explain(number);
        }
      }
      return;
    }
    const e = graph.edges.find((l) => l.id === id || l.more?.some((m) => m.id === id));
    if (!e) {
      if (file && mode !== '全图' && all.some((e) => e.id === id)) {
        mode = '全图';
        active = id;
        void layout().then(() => {
          if (hash().get('view') === 'graph') {
            bring(id);
          }
        });
      }
      return;
    }
    if (step >= 0 && current().id !== id) {
      explain(d!.graph.edges.findIndex((k) => k.id === id));
    }
    active = id;
    selected = '';
    highlight();
    reveal({ x: e.x - 50, y: e.y - 16, width: 100, height: 36, id: '', code: '', color: '' });
  }
  function bring(id: string) {
    if (!graph) {
      return;
    }
    locate(id);
    const number = d?.graph.edges?.findIndex((e) => e.id === id) ?? -1;
    // 先让画布内的选中位置可见，再让浏览器滚动到真实线段或步骤。只滚动图框会漏掉末条关系。
    const target = list ? $('[data-step="' + number + '"]', steps) : $('.selected-wire', surface);
    if (!target) {
      return;
    }
    const marker = list ? target : $('.edge-label', target);
    if (!list) {
      const edge = graph.edges.find((e) => e.id === target.dataset.edge)!;
      reveal({ x: edge.x - 90, y: edge.y - 22, width: 180, height: 44, id: '', code: '', color: '' });
    }
    target.focus({ preventScroll: true });
    marker.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    const area = marker.getBoundingClientRect();
    const header = $('header').getBoundingClientRect();
    if (!expanded && (area.top < header.bottom + 12 || area.bottom > innerHeight - 10)) {
      window.scrollBy(0, area.top - innerHeight * 0.48);
    }
    remember();
  }
  function syncChoice() {
    const option = activeCase(d || undefined);
    if (option) {
      locate(option.evidence);
    } else if (!hash().get('ev')) {
      active = '';
      step = -1;
      coach.innerHTML = '';
      root.classList.remove('playing');
      highlight();
    }
  }

  function toggleFull() {
    expanded = !expanded;
    root.classList.toggle('expanded', expanded);
    document.body.classList.toggle('locked', expanded);
    $('[data-act=full]', root).innerHTML = ico(expanded ? 'Minimize' : 'Maximize');
    requestAnimationFrame(() => {
      if (!userScale) {
        fit();
      } else {
        scale(zoom);
      }
    });
  }
  function showEdge(code: string) {
    // 全库探索时，邻居还可能关联另一文件。先跳到真正包含该引用的局部图再展开证据。
    if (center) {
      const ref = all.find((e) => e.id === code);
      if (ref && ref.from !== center && ref.to !== center) {
        go(browse(ref.from) + '&ev=' + code);
        return;
      }
    }
    locate(code);
    const bundle = graph.edges.find((l) => l.id === code || l.more?.some((m) => m.id === code))?.more;
    if (bundle && bundle.length > 1) {
      insight.innerHTML =
        '<b>同向引用</b> ' +
        bundle.map((e) => `<button data-ev="${e.id}">${e.style} · L${e.line}</button>`).join('');
    }
    if (expanded) {
      toggleFull();
    }
    remember();
    go(param({ ev: code, at: '', view: '' }));
    root.dispatchEvent(new CustomEvent('evidence', { detail: code }));
  }
  if (file) {
    const query = $<HTMLInputElement>('input', root),
      results = $('.matches', root);
    query.oninput = () => {
      const text = query.value.toLowerCase().trim();
      const choices = center ? uniq([center, ...all.flatMap((e) => [e.from, e.to])]) : anchors;
      const matches = choices.filter(
        (s) =>
          s.toLowerCase().includes(text) ||
          data.files[s]?.defs.some((d) => d.name.toLowerCase().includes(text)),
      );
      const refs = all.filter((e) =>
        [e.id, ...e.member.map((m) => m.name + ' ' + m.local)].join(' ').toLowerCase().includes(text),
      );
      results.innerHTML = text
        ? refs
            .slice(0, 6)
            .map(
              (e) =>
                `<button data-match="${e.id}">${esc(base(e.from))} → ${esc(base(e.to))} <small>${e.id}</small></button>`,
            )
            .join('') +
            matches
              .slice(0, 24)
              .map((s) => `<button data-hit="${esc(s)}">${esc(s)}</button>`)
              .join('') || '<small>没有匹配的文件或绑定</small>'
        : '';
    };
    query.onkeydown = (e) => {
      if (e.key === 'Escape') {
        results.innerHTML = '';
      }
      if (e.key === 'Enter') {
        $('button', results)?.click();
      }
    };
    $('.lookup', root).addEventListener('focusout', (event) => {
      if (!$('.lookup', root).contains(event.relatedTarget as Node | null)) {
        results.innerHTML = '';
      }
    });
  }
  let dragged = false;
  root.onclick = async (ev) => {
    const el = (ev.target as Element).closest<HTMLElement>('button,[data-node],[data-edge]');
    if (!el || dragged) {
      return;
    }
    const a = el.dataset;
    if (a.node) {
      return selectNode(a.node);
    }
    if (a.edge || a.ev) {
      return showEdge(a.edge || a.ev!);
    }
    if (a.step) {
      return explain(+a.step);
    }
    if (a.hit || a.match) {
      $('.matches', root).innerHTML = '';
      const target = a.hit || all.find((e) => e.id === a.match)!.from;
      if (center && target !== center) {
        go(browse(target) + (a.match ? '&ev=' + a.match : ''));
        return;
      }
      if (!graph.nodes.some((n) => n.id === target)) {
        mode = '全图';
        await layout();
      }
      if (a.hit) {
        selectNode(target);
      } else {
        showEdge(a.match!);
      }
    }
    if (a.team || a.neighbor) {
      team = a.team || team;
      localNeighbor = a.neighbor || '';
      active = '';
      selected = '';
      insight.innerHTML = '';
      userScale = false;
      await layout();
      remember();
      return;
    }
    if (a.mode) {
      mode = a.mode;
      userScale = false;
      team = '';
      localNeighbor = '';
      if (center && selected && selected !== center && a.mode !== '全图') {
        go(browse(selected) + '&mode=' + encodeURIComponent(a.mode));
        return;
      }
      focus = mode === '入口概览' ? center || anchors[0] : selected || focus;
      active = '';
      if (center && focus !== center && mode === '全图') {
        focus = center;
      }
      await layout();
    }
    switch (a.act) {
      case 'list':
        list = !list;
        showList();
        break;
      case 'play':
        explain(step < 0 ? 0 : step);
        break;
      case 'next':
        explain(step + 1);
        break;
      case 'prev':
        explain(step - 1);
        break;
      case 'stop':
        root.classList.remove('playing');
        coach.innerHTML = '';
        step = -1;
        active = '';
        highlight();
        break;
      case 'reset': {
        selected = '';
        active = '';
        step = -1;
        coach.innerHTML = '';
        insight.innerHTML = '';
        root.classList.remove('playing');
        userScale = false;
        vertical = false;
        mode = file ? '入口概览' : '';
        team = '';
        localNeighbor = '';
        focus = center || anchors[0] || '';
        sessionStorage.removeItem(storageKey);
        await layout();
        break;
      }
      case 'minus':
        userScale = true;
        scale(zoom / 1.18);
        remember();
        break;
      case 'plus':
        userScale = true;
        scale(zoom * 1.18);
        remember();
        break;
      case 'fit':
        fit(true);
        userScale = true;
        remember();
        break;
      case 'layout':
        if (file) {
          vertical = !vertical;
        }
        await layout();
        break;
      case 'full':
        toggleFull();
        break;
    }
  };
  port.onwheel = (e) => {
    if (!e.ctrlKey && !e.metaKey) {
      return;
    }
    userScale = true;
    e.preventDefault();
    const box = port.getBoundingClientRect();
    scale(zoom * Math.exp(-e.deltaY * 0.002), { x: e.clientX - box.x, y: e.clientY - box.y });
    remember();
  };
  port.onpointerdown = (e) => {
    dragged = false;
    const target = (e.target as Element).closest<HTMLElement>('.vertex')?.dataset.node;
    const n = !seq && !d?.graph.plan && graph?.nodes.find((b) => b.id === target);
    const x = e.clientX,
      y = e.clientY,
      sl = port.scrollLeft,
      st = port.scrollTop,
      ox = n ? n.x : 0,
      oy = n ? n.y : 0;
    if (e.pointerType === 'touch' && !n) {
      return;
    }
    port.onpointermove = (v) => {
      if (!v.buttons) {
        return;
      }
      const dx = v.clientX - x,
        dy = v.clientY - y;
      if (!dragged && Math.hypot(dx, dy) < 5) {
        return;
      }
      if (!dragged) {
        port.setPointerCapture(e.pointerId);
      }
      dragged = true;
      if (!n) {
        port.scrollLeft = sl - dx;
        port.scrollTop = st - dy;
        return;
      }
      n.x = Math.max(1, Math.min(graph.width - n.width - 1, ox + dx / zoom));
      n.y = Math.max(1, Math.min(graph.height - n.height - 1, oy + dy / zoom));
      for (const l of graph.edges.filter((r) => r.from === n.id || r.to === n.id)) {
        const a = graph.nodes.find((k) => k.id === l.from)!,
          b = graph.nodes.find((k) => k.id === l.to)!;
        const horizontal = Math.abs(b.x - a.x) > Math.abs(b.y - a.y);
        const v1 = { x: a.x + a.width / 2, y: a.y + a.height / 2 },
          v2 = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
        const axis = horizontal ? 'x' : 'y',
          dir = Math.sign(v2[axis] - v1[axis]);
        v1[axis] += (dir * (horizontal ? a.width : a.height)) / 2;
        v2[axis] -= (dir * (horizontal ? b.width : b.height)) / 2;
        l.x = (v1.x + v2.x) / 2;
        l.y = (v1.y + v2.y) / 2;
        l.points = [
          v1,
          { ...v1, [axis]: (v1[axis] + v2[axis]) / 2 },
          { ...v2, [axis]: (v1[axis] + v2[axis]) / 2 },
          v2,
        ];
      }
      paint();
    };
    port.onpointerup = port.onpointercancel = () => {
      port.onpointermove = null;
      setTimeout(() => {
        dragged = false;
      }, 0);
    };
  };
  const key = (ev: KeyboardEvent) => {
    if (graph && port.contains(document.activeElement) && !ev.metaKey && !ev.ctrlKey) {
      if (['+', '=', '-', '0', 'Home'].includes(ev.key)) {
        ev.preventDefault();
        const op = ev.key === '0' ? 'fit' : ev.key === 'Home' ? 'reset' : ev.key === '-' ? 'minus' : 'plus';
        $('[data-act=' + op + ']', root).click();
        return;
      }
    }
    if (ev.key === 'Escape' && expanded) {
      toggleFull();
    }
    if ((ev.target as Element)?.matches('input,textarea') || $('dialog').hasAttribute('open')) {
      return;
    }
    if (step >= 0 && ['ArrowLeft', 'ArrowRight'].includes(ev.key)) {
      ev.preventDefault();
      explain(step + (ev.key === 'ArrowLeft' ? -1 : 1));
    }
    if (ev.key === 'Enter' && (ev.target as Element).matches('.vertex,.wire')) {
      (ev.target as Element).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
  };
  let small = innerWidth <= 560;
  const resize = () => {
    if (small !== innerWidth <= 560 && file) {
      small = innerWidth <= 560;
      userScale = false;
      void layout();
      return;
    }
    if (!userScale) {
      fit();
    }
  };
  window.addEventListener('keydown', key);
  window.addEventListener('resize', resize);
  showList();
  layout().catch((err) => {
    root.dataset.ready = 'error';
    info(String(err));
    console.error(err);
  });
  return {
    locate,
    bring,
    syncChoice,
    remember,
    destroy() {
      remember();
      window.removeEventListener('keydown', key);
      window.removeEventListener('resize', resize);
      document.body.classList.remove('locked');
    },
  };
}
