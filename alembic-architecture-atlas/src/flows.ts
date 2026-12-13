import { $, $$, data, esc, ico, hash, read, go, copy, type Data } from './model';
import { codeBlock, locationLink } from './source';

type Fields = Record<string, string>;
type Ref = { path: string; line: number; end: number; scope?: string; owner?: string; matcher?: string };
const labels = { source: '源码', test: '测试断言', contract: '合同与输入' };
type Tab = keyof typeof labels;
type Moment = {
  edge: string;
  doc: string;
  entry: string | null;
  relation: string;
  caseRef?: string;
  title: string;
  caller: string;
  worker: string;
  rule: string;
  changes: Fields;
  grade: string;
  limit: string;
  proof: Record<Tab, Ref[]>;
};
type Scene = {
  id: string;
  title: string;
  peer: string;
  entry: string | null;
  inputs: Fields;
  steps: Moment[];
  focus: number;
  fields: Fields;
  verdict: string;
};
export type Flow = {
  id: string;
  name: string;
  question: string;
  premise: string;
  topics: string[];
  kind: string;
  note: string;
  scenes: Scene[];
};
const num = (n: number) => String(n + 1).padStart(2, '0');
const tabs = Object.keys(labels) as Tab[];
function link(g: Flow, s = g.scenes[0], against = s.peer, i = s.focus, proof: Tab = 'source') {
  return `#/flows/${g.id}/${s.id}/${s.steps[i].edge}?against=${against}&at=${i + 1}&proof=${proof}`;
}
function resolve(url: string) {
  const [path, query] = url.split('?');
  const [, , id, scene, edge] = path.split('/');
  const q = new URLSearchParams(query);
  const g = data.flows.find((x) => x.id === id) || data.flows[0];
  const a = g.scenes.find((x) => x.id === scene) || g.scenes[0];
  const peer =
    g.scenes.find((x) => x.id === q.get('against') && x !== a) || g.scenes.find((x) => x.id === a.peer)!;
  // 一条原图关系可对应多个回调。仅在关系和序号都匹配时采用序号，兼容只带 E 编号的链接。
  const n = Number(q.get('at')) - 1;
  const at = a.steps[n]?.edge === edge && a.steps[n] ? n : a.steps.findIndex((m) => m.edge === edge);
  const i = at < 0 ? a.focus : at;
  const tab = tabs.find((k) => k === q.get('proof')) || 'source';
  return { g, a, peer, i, tab, url: link(g, a, peer.id, i, tab) };
}
export const canonicalFlow = () => resolve(location.hash).url;
function flowOrigin() {
  const q = hash();
  const from = q.get('from') || '';
  const origin =
    q.get('flow') ||
    (from.startsWith('#/flows/') ? from : new URLSearchParams(from.split('?')[1]).get('flow'));
  return origin?.startsWith('#/flows/') ? resolve(origin) : undefined;
}
export function flowReturn() {
  const ctx = flowOrigin();
  return ctx ? `<a class="flow-back" href="${esc(ctx.url)}">${ico('ArrowLeft', 14)} 返回推演</a>` : '';
}
export function topicFlows(topic: string) {
  const groups = data.flows.filter((g) => g.topics.includes(topic));
  return groups.length
    ? `<div class="topic-flows"><b>${ico('Waypoints')} 业务推演</b>${groups.map((g) => `<a href="${esc(link(g))}">${g.name} ↗</a>`).join('')}</div>`
    : '';
}
export function flowHits(q: string, hit: (url: string, k: string, t: string) => string) {
  const found: string[] = [];
  for (const g of data.flows) {
    for (const a of g.scenes) {
      const matches = (text: string) => text.toLowerCase().includes(q);
      const index = q
        ? a.steps.findIndex((step) =>
            matches(
              [
                step.edge,
                step.entry,
                step.title,
                step.caller,
                step.worker,
                step.rule,
                step.limit,
                JSON.stringify(step.changes),
                ...Object.values(step.proof)
                  .flat()
                  .map((r) => [r.path, r.scope, r.owner, r.line].join(' ')),
              ].join(' '),
            ),
          )
        : -1;
      if (
        index < 0 &&
        !matches(
          [
            g.question,
            g.premise,
            g.name,
            g.note,
            a.title,
            a.verdict,
            JSON.stringify(a.inputs),
            data.entries.find((e) => e.id === a.entry)?.path,
          ].join(' '),
        )
      ) {
        continue;
      }
      const i = index === -1 ? a.focus : index;
      const m = a.steps[i];
      found.push(
        hit(
          link(g, a, a.peer, i),
          '推演 · ' + g.name,
          a.title + ' · ' + (index >= 0 ? m.title + ' ' + m.edge : g.question),
        ),
      );
    }
  }
  return found;
}
function entryLinks(e: Data['entries'][number] | undefined, origin: string) {
  if (!e) {
    return '';
  }
  const href = '#/entry/' + e.id + '?flow=' + encodeURIComponent(origin);
  return `<a data-declaration href="${href}">${ico('Terminal', 14)} 声明 L${e.line}</a><a data-handler href="${href}&amp;at=handler">处理函数 L${e.handler}</a>`;
}
// 在入口与独立行段页保留该时刻的查证链。没有来源的旧入口仍可从当前声明开始。
export function wireFlowEvidence(main: HTMLElement, id: string) {
  const target = $('.source-actions', main);
  if (!target) {
    return;
  }
  const ctx = flowOrigin();
  if (ctx) {
    const { g, a, peer, i, url } = ctx,
      m = a.steps[i];
    for (const el of $$<HTMLAnchorElement>('.source-actions a[href^="#/entry/"]', main)) {
      const [path, args] = el.hash.split('?');
      const params = new URLSearchParams(args);
      params.set('flow', url);
      el.href = path + '?' + params;
    }
    const e = data.entries.find((x) => x.id === m.entry);
    const test = m.proof.test[0],
      src = m.proof.source[0];
    target.insertAdjacentHTML(
      'afterend',
      `<div class="flow-cross">${id ? '' : entryLinks(e, url)}${locationLink(src.path, src.line, src.end, src.scope, '本步实现', url)}${test ? locationLink(test.path, test.line, test.end, test.owner, '本步断言', link(g, a, peer.id, i, 'test')) : `<a href="${esc(link(g, a, peer.id, i, 'test'))}">查看证据缺口</a>`}</div>`,
    );
  } else if (id) {
    const shortcuts = data.flows.flatMap((g) => {
      const a = g.scenes.find((x) => x.entry === id);
      if (!a) {
        return [];
      }
      const i = a.steps.findIndex((x) => x.entry === id);
      return [`<a data-to-flow href="${esc(link(g, a, a.peer, i))}">业务推演 · ${g.name} ↗</a>`];
    });
    if (shortcuts.length) {
      target.insertAdjacentHTML('afterend', '<div class="flow-cross">' + shortcuts.join('') + '</div>');
    }
  }
}
function graphLink(m: Moment, url: string) {
  const params = new URLSearchParams({ ev: m.edge, view: 'graph', flow: url });
  if (m.caseRef) {
    const [key, n] = m.caseRef.split('/');
    params.set('case', key);
    params.set('choice', n);
  }
  return read(m.doc) + '?' + params;
}
function compare(a: Scene, b: Scene) {
  const rows = (left: Fields, right: Fields) =>
    [...new Set([...Object.keys(left), ...Object.keys(right)])]
      .sort((x, y) => Number(left[x] === right[x]) - Number(left[y] === right[y]))
      .map((k) => {
        const changed = left[k] !== right[k];
        return `<div class="field-row ${changed ? 'diff' : ''}"><b>${esc(k)} <small>${changed ? '不同' : '相同'}</small></b><span>${esc(left[k] ?? '未涉及')}</span><span>${esc(right[k] ?? '未涉及')}</span></div>`;
      })
      .join('');
  return `<section class="compare-block"><h2>输入与最终结果</h2><small>未涉及表示本例没有该观察项，不作零值处理。</small><div class="comparison">
 <div class="field-row field-heading"><b>输入</b><strong>${a.title}</strong><strong>${b.title}</strong></div>${rows(a.inputs, b.inputs)}
 <div class="field-row field-heading"><b>最终观察</b><strong>${a.title}</strong><strong>${b.title}</strong></div>${rows(a.fields, b.fields)}
 </div></section>`;
}
function sources(m: Moment, tab: Tab, href: (t: Tab) => string, url: string) {
  const refs = m.proof[tab],
    entry = data.entries.find((e) => e.id === m.entry);
  return `<section class="flow-evidence" tabindex="-1">
 <div class="proof-head"><h2>本步查证</h2><strong>${m.grade}</strong></div>
 <div class="proof-nav">${tabs.map((t) => `<a data-tab="${t}" aria-current="${tab === t}" href="${esc(href(t))}">${labels[t]} · ${m.proof[t].length}</a>`).join('')}</div>
 <p class="proof-limit">${esc(m.limit)}</p>
 <div class="flow-cross"><a data-original href="${esc(graphLink(m, url))}">${ico('Network', 15)} ${m.caseRef ? '原图条件' : '相关原图'} ${m.edge} · ${m.relation}</a>
 ${entry ? `<small>${entry.kind} ${esc(entry.path)}</small>` : ''}${entryLinks(entry, url)}</div>
 ${
   refs
     .map(
       (
         r,
         j,
       ) => `<details class="flow-code" ${j === 0 ? 'open' : ''}><summary>${esc(r.scope || r.owner)}${r.matcher ? ' · ' + esc(r.matcher) : ''}<small>${esc(r.path)} · L${r.line}–${r.end}</small></summary>
 ${locationLink(r.path, r.line, r.end, r.scope || r.owner, '打开行段', url)}
 ${codeBlock(r.path, r.line, r.end, r.line, r.end)}</details>`,
     )
     .join('') || '<p>没有定位到匹配本步的断言。请对照源码与合同核实判断条件。</p>'
 }
 <button data-local=".flow-time">${ico('History', 15)} 回到当前时刻</button></section>`;
}
// 比较实际动作与观察值，排除仅证明范围不同的文本。切换到另一条路径时按动作名称定位同一时刻。
function firstChange(a: Scene, b: Scene) {
  const signature = (m: Moment) => JSON.stringify([m.edge, m.title, m.caller, m.worker, m.changes]);
  const index = a.steps.findIndex((m, i) => !b.steps[i] || signature(m) !== signature(b.steps[i]));
  return index === -1 ? a.steps.length : index;
}
let pending = '';
export function renderFlows(main: HTMLElement, restore: number | undefined, within: boolean) {
  if (!within) {
    window.scrollTo(0, 0);
  }
  const { g, a, peer: b, i, tab, url } = resolve(location.hash);
  const index = data.flows.indexOf(g),
    m = a.steps[i];
  const diff = firstChange(a, b),
    now = link.bind(null, g, a, b.id);
  const at = (n: number) => esc(now(n, tab));
  const swapIndex = b.steps.findIndex((x) => x.title === m.title);
  const jump = link(g, b, a.id, swapIndex < 0 ? b.focus : swapIndex, tab);
  const prev = data.flows[(index + data.flows.length - 1) % data.flows.length],
    next = data.flows[(index + 1) % data.flows.length];
  const before = Object.assign({}, ...a.steps.slice(0, i).map((x) => x.changes)) as Fields;
  const observable = (x: Scene) =>
    a.steps[diff]?.worker === b.steps[diff]?.worker ? x.steps[diff]?.caller : x.steps[diff]?.worker;
  const inputDelta = Object.keys(a.inputs).filter((k) => a.inputs[k] !== b.inputs[k]);
  const stepper = (j: number, prev: boolean) =>
    `<a aria-label="${prev ? '上一步' : '下一步'}" data-move="${j}" ${a.steps[j] ? `href="${at(j)}"` : 'aria-disabled="true"'}>${ico(prev ? 'ArrowLeft' : 'ArrowRight', 16)}</a>`;
  document.title = g.name + ' · ' + a.title + ' · Alembic 业务推演';
  main.innerHTML = `<div class="flows" data-group="${g.id}" data-scene="${a.id}" data-against="${b.id}">
 <div class="flow-strip">${data.flows.map((x, j) => `<a data-group-link="${x.id}" aria-current="${g === x}" href="${esc(link(x))}"><em>${num(j)}</em> ${x.name}</a>`).join('')}</div>
 <div class="flow-choose"><a href="${esc(link(prev))}" aria-label="上一组">${ico('ArrowLeft')}</a><select aria-label="选择推演">${data.flows.map((x, j) => `<option value="${esc(link(x))}" ${x === g ? 'selected' : ''}>${num(j)} / ${String(data.flows.length).padStart(2, '0')}　${x.name}</option>`).join('')}</select><a href="${esc(link(next))}" aria-label="下一组">${ico('ArrowRight')}</a></div>
 <div class="flow-intro"><div class="flow-kicker">${ico('Waypoints', 18)} 业务推演 <span> /　${g.kind} · 只读样例</span></div><div><button data-act="flow-search">${ico('Search', 16)}搜索推演</button><button data-share>${ico('Link2', 16)}复制链接</button></div></div>
 <h1>${g.question}</h1><p class="premise">${esc(g.premise)}</p>
 <div class="flow-controls"><div class="flow-scenes">${g.scenes.map((x) => `<a data-scene-link="${x.id}" aria-current="${a === x}" href="${esc(x === a ? url : link(g, x, x.peer, x.focus, tab))}">${x.title}</a>`).join('')}</div>
 <div class="versus"><label>对照 <select aria-label="对照情境">${g.scenes
   .filter((x) => x !== a)
   .map(
     (x) =>
       `<option value="${esc(link(g, a, x.id, i, tab))}" ${b === x ? 'selected' : ''}>${x.title}</option>`,
   )
   .join('')}</select></label><a data-swap href="${esc(jump)}">⇄ 互换</a></div></div>
 <section class="flow-summary"><div><small>改变${inputDelta.length > 1 ? ' ' + inputDelta.length + ' 项' : ''} · ${inputDelta.join('、')}</small><a class="diverge" href="${at(Math.min(diff, a.steps.length - 1))}" data-first="${diff + 1}">第 ${num(diff)} 步开始不同 ↘</a><span>${esc(observable(a) || '已结束')} ／ ${esc(observable(b) || '已结束')}</span></div>
 <div><small>当前 · ${a.title}</small><strong>${esc(a.verdict)}</strong></div><div><small>对照 · ${b.title}</small><span>${esc(b.verdict)}</span></div></section>
 <section class="flow-time" aria-label="双轨时间线"><div class="time-head"><h2>双轨时间线</h2><span>第 ${num(i)} / ${a.steps.length} 步</span>${stepper(i - 1, true)}${stepper(i + 1, false)}<button data-local=".flow-evidence">查证 ↘</button></div>
 <div class="time-body"><div class="time-key"><strong>时刻</strong><span>${ico('Terminal', 15)} 调用者</span><span>${ico('Layers', 15)} 后台与产物</span></div>
 <div class="time-overflow"><div class="moments" style="--n:${a.steps.length}">${a.steps.map((x, j) => `<a data-moment="${j}" aria-current="${i === j ? 'step' : 'false'}" href="${at(j)}"><b><em>${num(j)}</em>${x.title}</b><span>${esc(x.caller)}</span><span>${esc(x.worker)}</span><small>${[j === diff ? '首次分歧' : '', j === a.steps.length - 1 ? '终点' : '', j === i ? '选中' : ''].filter(Boolean).join(' · ')}</small></a>`).join('')}</div></div></div>
 <div class="moment-info" aria-live="polite" data-selected="${m.edge}"><div><small>${m.edge}　·　本步判断</small><h3>${m.title}</h3><p>${esc(m.rule)}</p></div>
 <div class="changes">${Object.entries(m.changes)
   .map(
     ([k, v]) =>
       `<div><code>${esc(k)}</code><span>${before[k] === v ? '沿用 ' : Object.hasOwn(before, k) ? `<del>${esc(before[k])}</del> → ` : ''}<b>${esc(v)}</b></span></div>`,
   )
   .join('')}</div></div></section>
 <div class="flow-audit">${sources(m, tab, (t) => now(i, t), url)}${compare(a, b)}</div>
 <p class="flow-note"><b>证据边界</b>　${g.note} 本页为只读推演，测试来自仓库静态查阅，本轮未执行产品测试。源码基线 ${data.baselineCommit.slice(0, 8)}。</p>
 <div class="flow-next"><a href="${esc(link(prev))}">← ${prev.name}</a><a href="${esc(link(next))}">${next.name} →</a></div></div>`;
  const box = $('.flows'),
    strip = $('.time-overflow'),
    chosen = $<HTMLAnchorElement>('[aria-current=step]');
  const center = () => {
    strip.scrollLeft = chosen.offsetLeft - (strip.clientWidth - chosen.clientWidth) / 2;
  };
  center();
  const focus = (selector: string) => {
    const el = $(selector);
    if (!el) {
      return;
    }
    el.focus({ preventScroll: true });
    const r = el.getBoundingClientRect();
    if (r.top < 66 || r.bottom > innerHeight || selector.startsWith('.flow-')) {
      el.scrollIntoView({ block: selector.startsWith('.flow-') ? 'start' : 'nearest' });
    }
  };
  box.onclick = (event) => {
    const node = (event.target as Element).closest<HTMLElement>('a,button');
    if (!node || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    if (node.hasAttribute('data-share')) {
      copy(location.href.split('#')[0] + url);
    }
    if (node.dataset.local) {
      focus(node.dataset.local === '.flow-time' ? '[aria-current=step]' : node.dataset.local);
    }
    if (node.hasAttribute('data-first')) {
      pending = '[aria-current=step]';
    } else if (node.matches('[data-moment],[data-move]')) {
      pending = '[aria-current=step]';
    } else if (node.dataset.tab) {
      pending = '.proof-nav [aria-current=true]';
    } else if (node.matches('[data-swap]')) {
      pending = '[data-swap]';
    } else if (node.dataset.sceneLink) {
      pending = '.flow-scenes [aria-current=true]';
    }
    if (node instanceof HTMLAnchorElement && node.hash === location.hash && pending) {
      focus(pending);
      pending = '';
    }
  };
  for (const sel of $$<HTMLSelectElement>('select', box)) {
    sel.onchange = () => {
      if (sel.closest('.versus')) {
        pending = '.versus select';
      }
      go(sel.value);
    };
  }
  strip.onkeydown = (event) => {
    const n = (
      { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: a.steps.length - 1 } as Record<string, number>
    )[event.key];
    if (!a.steps[n] || n === i) {
      return;
    }
    event.preventDefault();
    pending = '[aria-current=step]';
    go(now(n, tab));
  };
  if (pending) {
    const target = pending;
    pending = '';
    focus(target);
  } else {
    window.scrollTo(0, restore ?? 0);
  }
}
