import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { checkFlows } from './flow-browser.mjs';
import { checkReading } from './reading.mjs';
import { serve } from './serve.mjs';
import { load, sha, json } from './scan.mjs';

process.env.TMPDIR = resolve('.tmp');
for (const dir of ['proof', '.tmp', '.tmp/chrome', '.tmp/frames']) {
  mkdirSync(dir, { recursive: true });
}
const binary = process.env.ATLAS_CHROME;
const atlas = JSON.parse(load('dist/atlas.json'));
const { app, url } = await serve();
const proof = {
  signature: atlas.signature,
  status: 'pending',
  views: [],
  interactions: [],
  screenshots: {},
  issues: [],
};
const errors = [];
let browser;
const quick = process.argv.includes('--preview');
const click = async (p, s) => p.locator(s).first().click({ timeout: 7500 });
async function visit(p, to) {
  await p.goto(url + '#/' + to);
  if (to.startsWith('doc/')) {
    const d = atlas.docs.find((d) => d.id === to.slice(4).split('?')[0]);
    await p
      .locator('.crumb .chip')
      .filter({ hasText: new RegExp('^' + d.diagramId + '$') })
      .waitFor();
    await p.locator('#diagram[data-ready=yes]').waitFor();
  } else if (to.startsWith('file?')) {
    await p.locator('.library .chart[data-ready=yes]').waitFor();
  } else if (to === 'home') {
    await p.locator('.hero').waitFor();
  }
}
async function snap(p, name) {
  const f = 'proof/' + name + '.jpg';
  const bytes = await p.screenshot({ path: f, type: 'jpeg', quality: 93, animations: 'disabled' });
  proof.screenshots[f] = sha(bytes);
}
async function newPage(width, height) {
  const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  p.setDefaultTimeout(16000);
  p.on('pageerror', (err) => {
    console.error('page', err.message);
    errors.push(err.message);
  });
  return p;
}
async function preview() {
  const p = await newPage(1440, 900);
  await visit(p, 'home');
  await snap(p, 'home');
  await visit(p, 'doc/story');
  await click(p, '[data-act=play]');
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('ArrowRight');
  await snap(p, 'story');
  await visit(p, 'doc/02-files');
  await click(p, '[data-mode=全图]');
  await p.waitForSelector('[data-ready=yes]');
  await p.mouse.move(15, 15);
  await p.locator('article h1').evaluate((x) => x.scrollIntoView({ block: 'start' }));
  await snap(p, 'files');
  await p.setViewportSize({ width: 390, height: 844 });
  await visit(p, 'doc/02');
  await snap(p, 'mobile');
  await visit(p, 'home');
  await snap(p, 'mobile-home');
  await p.setViewportSize({ width: 865, height: 900 });
  await visit(p, 'doc/14');
  await click(p, '[data-act=theme]');
  await p.mouse.move(5, 5);
  await p.locator('#diagram').evaluate((x) => x.scrollIntoView({ block: 'center' }));
  await snap(p, 'tablet');
  await p.close();
}
async function measure(p, d, size) {
  await visit(p, 'doc/' + d.id);
  const narrow = await p.locator('.step-list button').count();
  if (narrow) {
    assert.equal(narrow, d.graph.edges.length);
    await click(p, '[data-act=list]');
  }
  await p.mouse.move(5, 5);
  const initial = await p.locator('.vertex').count();
  const expectedEdges = d.graph.ids
    ? new Set(atlas.edges.filter((e) => d.graph.ids.includes(e.id)).map((e) => e.from + ' → ' + e.to)).size
    : d.graph.edges.length;
  if (d.graph.ids) {
    await click(p, '[data-mode=全图]');
    await p.waitForSelector('[data-ready=yes]');
  }
  const metrics = await p.evaluate(() => {
    const els = (s) => Array.from(document.querySelectorAll(s));
    const nodes = els('.vertex'),
      edges = els('.wire');
    const textErrors = [],
      overlaps = [],
      crossings = [];
    const rects = nodes.map((n) => {
      const r = n.querySelector('rect').getBBox();
      const { e: x, f: y } = n.transform.baseVal.consolidate().matrix;
      for (const t of n.querySelectorAll('text')) {
        const b = t.getBBox();
        if (b.x < 2 || b.x + b.width > r.width - 2 || b.y < 1 || b.y + b.height > r.height - 1) {
          textErrors.push(t.textContent);
        }
      }
      return { x: x + 2, y: y + 2, x2: x + r.width - 2, y2: y + r.height - 2, id: n.dataset.node };
    });
    const hit = (a, b) => a.x < b.x2 && a.y < b.y2 && b.x < a.x2 && b.y < a.y2;
    for (const a of rects) {
      for (const b of rects) {
        if (a.id < b.id && hit(a, b)) {
          overlaps.push([a.id, b.id]);
        }
      }
    }
    const labels = [];
    for (const label of els('.wire .edge-label:not(.hidden-label)')) {
      const { e: x, f: y } = label.transform.baseVal.consolidate().matrix;
      const b = label.querySelector('text').getBBox();
      const rect = {
        x: x + b.x,
        y: y + b.y,
        x2: x + b.x + b.width,
        y2: y + b.y + b.height,
        id: label.closest('.wire').dataset.edge,
      };
      for (const other of labels.concat(rects)) {
        if (hit(rect, other)) {
          overlaps.push([rect.id, other.id]);
        }
      }
      labels.push(rect);
    }
    const segments = [];
    for (const edge of edges) {
      const id = edge.dataset.edge,
        path = edge.querySelector('.path'),
        points = path
          .getAttribute('d')
          .match(/-?\d+(?:\.\d+)?/g)
          .map(Number);
      for (let i = 2; i < points.length; i += 2) {
        const [x, y, x2, y2] = points.slice(i - 2, i + 2);
        const seg = { x: Math.min(x, x2), y: Math.min(y, y2), x2: Math.max(x, x2), y2: Math.max(y, y2), id };
        for (const b of rects) {
          if (hit(seg, b)) {
            overlaps.push([id, b.id]);
          }
        }
        for (const s of segments) {
          if (s.id !== id && hit(s, seg)) {
            crossings.push([id, s.id]);
          }
        }
        segments.push(seg);
      }
    }
    const svg = document.querySelector('.map-svg'),
      scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
    return {
      nodes: nodes.length,
      edges: edges.length,
      overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
      textErrors: textErrors.length,
      labels: textErrors,
      overlaps,
      crossings,
      minLabelPx: +(15 * scale).toFixed(2),
      theme: document.documentElement.dataset.theme,
    };
  });
  const report = { size, diagram: d.diagramId, initial, list: narrow, ...metrics };
  proof.views.push(report);
  if (
    metrics.nodes !== (d.graph.ids ? d.graph.selected.length : d.graph.nodes.length) ||
    metrics.edges !== expectedEdges ||
    metrics.overlaps.length ||
    metrics.overflow ||
    metrics.textErrors ||
    metrics.minLabelPx < 12
  ) {
    proof.issues.push(report);
  }
  if (size === '1440x900') {
    await p
      .locator('.chart')
      .screenshot({ path: '.tmp/frames/' + d.diagramId + '.jpg', quality: 80, type: 'jpeg' });
    const e = p.locator('.wire').first();
    // 选中边会提高其 SVG 绘制层级。先取不可变编号，再核对跳转，避免按 DOM 序位错配。
    const before = await e.getAttribute('data-edge');
    await e.focus();
    await p.keyboard.press('Enter');
    await p.waitForSelector('#proof[open] #detail pre');
    assert.equal(before, await p.locator('#detail .actions code').innerText());
    await click(p, '[data-act=backGraph]');
    await p.waitForURL(/view=graph/);
    await p.waitForSelector('.wire.selected-wire:focus');
    assert.ok(await p.locator('.wire.lit').count());
    report.evidenceJump = before;
  }
}
async function survey() {
  for (const [width, height] of [
    [1440, 900],
    [1280, 720],
    [865, 900],
    [390, 844],
  ]) {
    const p = await newPage(width, height);
    await visit(p, 'home');
    if ([1280, 865].includes(width)) {
      await click(p, '[data-act=theme]');
    }
    for (const slug of ['home', 'catalog', 'cases', 'ledger', 'index', 'entrypoints']) {
      await visit(p, slug);
      await p.waitForSelector(slug === 'home' ? '.hero' : '.library h1');
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
        false,
        slug + ' 溢出 ' + width,
      );
    }
    for (const d of atlas.docs) {
      try {
        await measure(p, d, width + 'x' + height);
      } catch (err) {
        console.error('检查中断', width, d.id);
        throw err;
      }
    }
    await p.close();
    console.log(width + 'px', proof.views.length, 'views', proof.issues.length, 'issues');
  }
}
try {
  browser = await chromium.launch({
    ...(binary ? { executablePath: binary } : { channel: 'chrome' }),
    headless: true,
    env: {
      ...process.env,
      HOME: resolve('.tmp/chrome'),
      XDG_CACHE_HOME: resolve('.tmp/chrome'),
      TMPDIR: resolve('.tmp'),
    },
    args: ['--disable-background-networking', '--disable-component-update', '--no-first-run'],
  });
  proof.browser = browser.version();
  if (!process.argv.includes('--interactions')) {
    await preview();
  }
  if (!quick) {
    if (!process.argv.includes('--interactions')) {
      await survey();
    }
    await interactions();
    assert.deepEqual(errors, []);
    assert.equal(proof.issues.length, 0, '请检查 .tmp/attempt.json 中的图形问题');
    if (!process.argv.includes('--interactions')) {
      await checkReading({ newPage, url, atlas, proof });
      await checkFlows({ newPage, url, atlas, proof });
      assert.deepEqual(errors, []);
      proof.status = 'pass';
      json('proof/browser.json', proof);
    }
    console.log('browser receipts', proof.views.length, proof.interactions.length);
  }
} finally {
  json('.tmp/attempt.json', proof);
  await browser?.close();
  app.close();
}
async function interactions() {
  const p = await newPage(1280, 720);
  const pass = (s) => {
    proof.interactions.push(s);
    console.log('✓', s);
  };
  const visible = (s) => p.locator(s).first().waitFor({ state: 'visible', timeout: 10000 });
  const choose = async (s) => {
    await click(p, s);
    await p.waitForSelector('[data-ready=yes]');
  };
  await visit(p, 'home');
  assert.equal(await p.locator('.trail a').count(), 4);
  await click(p, '[data-filter="知识生产"]');
  assert.equal(await p.locator('.cards a').count(), 6);
  await click(p, '[data-act=rows]');
  await visible('.rows a');
  await click(p, '[data-act=grid]');
  await click(p, '[data-filter=全部]');
  assert.equal(await p.locator('.cards a').count(), 22);
  pass('四入口、专题过滤与卡片列表切换');
  await click(p, '[data-act=theme]');
  assert.equal(await p.locator('html').getAttribute('data-theme'), 'light');
  await click(p, '[data-act=theme]');
  await click(p, '.plate[href="#/doc/09"] text');
  await visible('#diagram[data-ready=yes]');
  assert.ok(p.url().endsWith('/09'));
  pass('主题与立体图层跳转');
  await p.keyboard.press('Control+k');
  await visible('dialog input');
  await p.fill('dialog input', 'E-02-05');
  await click(p, '#hits a');
  console.log('搜索定位', new URL(p.url()).hash);
  await visible('#detail pre');
  assert.match(await p.locator('#detail').innerText(), /skipAsyncFill/);
  assert.match(await p.locator('#detail').innerText(), /间接覆盖/);
  pass('全局快捷键搜索证据并展开对应断言');
  await click(p, '[data-act=backGraph]');
  await p.waitForURL(/view=graph/);
  await p.waitForSelector('.wire.selected-wire:focus');
  await visible('.wire.lit');
  await choose('[data-act=play]');
  await p.keyboard.press('ArrowRight');
  assert.match(await p.locator('.coach').innerText(), /2 \/ 8/);
  await p.keyboard.press('ArrowLeft');
  await click(p, '[data-act=next]');
  assert.match(await p.locator('.coach').innerText(), /2 \/ 8/);
  await click(p, '[data-act=prev]');
  await click(p, '.coach [data-ev]');
  await p.waitForURL(/ev=E-02-01/);
  await p.locator('#detail .actions code').filter({ hasText: 'E-02-01' }).waitFor();
  await visible('#detail pre');
  pass('时序键盘、步进与反查源码');
  await click(p, '.options a:nth-child(2)');
  await p.waitForURL(/choice=1$/);
  await visible('.options a.selected:nth-child(2)');
  await click(p, '.options a:nth-child(3)');
  await p.waitForURL(/choice=2$/);
  await visible('.options a.selected:nth-child(3)');
  assert.match(await p.locator('.case dd strong').innerText(), /计数已满/);
  const deep = p.url();
  await p.reload();
  await visible('.case dd strong');
  assert.match(await p.locator('.case dd strong').innerText(), /计数已满/);
  await click(p, '.case summary');
  await visible('.case .scenario-row');
  assert.equal(await p.locator('.case .scenario-row').count(), 3);
  await click(p, '.case .actions a');
  await p.waitForURL(/ev=E-02-08/);
  await visible('#detail pre');
  await p.goBack();
  await p.waitForURL(deep);
  await visible('.options a.selected:nth-child(3)');
  await p.waitForFunction(
    () => Math.abs(document.querySelector('.case').getBoundingClientRect().top - 84) < 120,
  );
  await p.goForward();
  await p.locator('#detail .actions code').filter({ hasText: 'E-02-08' }).waitFor();
  await visible('#detail pre');
  pass('失败情境、整表、深链接重载、前进后退与位置恢复');
  await click(p, '[data-act=star]');
  await click(p, '[data-act=book]');
  assert.equal(await p.locator('#hits a').count(), 1);
  await click(p, 'dialog [data-act=close]');
  await click(p, '[data-act=focus]');
  assert.equal(await p.locator('aside').isVisible(), false);
  await click(p, '[data-act=focus]');
  await click(p, '[data-act=toc]');
  await visible('.toc a');
  await click(p, '.toc a:nth-of-type(2)');
  await p.waitForURL(/at=diagram/);
  pass('本地收藏、专注与页内目录');
  await visit(p, 'doc/02-files');
  await choose('[data-mode="全图"]');
  assert.equal(await p.locator('.vertex').count(), 6);
  const input = p.locator('.lookup input');
  await input.fill('runGenerateWorkflow');
  await click(p, '.matches button[data-match]');
  await visible('#detail .member');
  assert.match(await p.locator('#detail').innerText(), /runGenerateWorkflow/);
  assert.match(await p.locator('#detail').innerText(), /alembic coldstart/);
  await click(p, '[data-act=backGraph]');
  await p.waitForURL(/view=graph/);
  await p.waitForSelector('.wire.selected-wire:focus');
  await input.fill('lib/recipe-pipeline/generate/GenerateWorkflow.ts');
  await click(p, '.matches button[data-hit]');
  await visible('.insight a');
  pass('按符号、路径检索源码并查看绑定位置');
  for (const mode of ['上游', '下游', '相邻']) {
    await choose('[data-mode="' + mode + '"]');
    assert.ok((await p.locator('.wire').count()) > 0, mode);
  }
  await choose('[data-mode="全图"]');
  await choose('[data-act=layout]');
  await choose('[data-act=full]');
  await visible('.expanded');
  await choose('[data-act=fit]');
  const w = await p.locator('.surface').evaluate((s) => s.getBoundingClientRect().width);
  await choose('[data-act=plus]');
  assert.ok((await p.locator('.surface').evaluate((s) => s.getBoundingClientRect().width)) > w);
  await choose('[data-act=minus]');
  await p.keyboard.press('Escape');
  await p.waitForSelector('.expanded', { state: 'hidden' });
  pass('全图、上下游、相邻、重排、全屏、缩放和适配');
  await choose('[data-mode=入口概览]');
  const n = p.locator('.vertex').first();
  await n.scrollIntoViewIfNeeded();
  const b = await n.boundingBox(),
    start = await n.getAttribute('transform');
  await p.mouse.move(b.x + 25, b.y + 15);
  await p.mouse.down();
  await p.mouse.move(b.x + 49, b.y + 36, { steps: 6 });
  await p.mouse.up();
  assert.notEqual(await n.getAttribute('transform'), start);
  pass('节点拖动与连线重绘');
  await visit(p, 'doc/02-files');
  const targetId = atlas.docs.find((d) => d.id === '02-files').graph.ids[0];
  await input.fill(targetId);
  await click(p, '.lookup [data-match]');
  await visible('#detail pre');
  assert.equal(await p.locator('#detail code').first().innerText(), targetId);
  pass('依赖编号回查与多处引用消歧');
  await visit(p, 'index');
  await p.fill('.index-tools input', 'resolveColdStartWorkflowDimensionSelection');
  await click(p, '#file-list a');
  await visible('.library .chart[data-ready=yes]');
  assert.match(p.url(), /ColdStartWorkflow/);
  assert.ok((await p.locator('.wire').count()) > 0);
  await choose('.modes [data-mode=全图]');
  assert.ok((await p.locator('.wire').count()) > 5);
  pass('全局索引到高连接文件的直接依赖探索');
  await visit(p, 'entrypoints');
  await p.fill('.library input', '/api/v1/jobs/bootstrap');
  assert.equal(await p.locator('#entry-list a').count(), 1);
  await p.fill('.library input', '--wait');
  assert.ok((await p.locator('#entry-list a').count()) >= 2);
  await p.fill('.library input', 'alembic ghost');
  assert.match(await p.locator('#entry-list').innerText(), /\[action\].*默认 status/);
  pass('命令与 HTTP 挂载查询');
  await visit(p, 'doc/story');
  await click(p, 'a.inline-proof[href$="ev=E-STORY-05"]');
  await p.locator('#detail .actions code').filter({ hasText: 'E-STORY-05' }).waitFor();
  assert.match(await p.locator('#detail').innerText(), /V2ToolSystem\.test\.ts/);
  pass('正文内联证据链接定位到提交合同断言');
  await visit(p, 'file?path=bin%2Fcli.ts');
  await choose('.modes [data-mode=全图]');
  await click(p, '.vertex[data-node="bin/cli.ts"]');
  const grouped = p.locator('.wire[data-edge="I-010833418507"]');
  assert.match(await grouped.getAttribute('aria-label'), /多类引用/);
  await click(p, '.insight [data-ev="I-f712ca891a84"]');
  await p.locator('#detail .actions code').filter({ hasText: 'I-f712ca891a84' }).waitFor();
  assert.equal(await grouped.locator('.hidden-label text').textContent(), '动态');
  assert.match(await p.locator('#detail').innerText(), /alembic start/);
  pass('同向类型与动态引用分别显示');
  await click(p, '[data-act=backGraph]');
  await p.waitForURL(/view=graph/);
  await p.waitForSelector('.wire.selected-wire:focus');
  await click(p, '.vertex[data-node="lib/Bootstrap.ts"]');
  const hop = atlas.edges.find((e) => e.from === 'lib/Bootstrap.ts' && e.to.endsWith('/Gateway.ts'));
  await click(p, '.insight [data-ev="' + hop.id + '"]');
  await p.locator('#detail .actions code').filter({ hasText: hop.id }).waitFor();
  assert.match(p.url(), /Bootstrap\.ts/);
  await click(p, '[data-act=backGraph]');
  await p.waitForURL(/view=graph/);
  await p.waitForSelector('.wire.selected-wire:focus');
  await visible('.wire[data-edge="' + hop.id + '"].lit');
  pass('跨中心文件的邻接边可以从证据返回原图');
  await visit(p, 'cases');
  await p.fill('.library input', '语义降级');
  assert.equal(await p.locator('.case').count(), 1);
  await click(p, '.case .scenario-row:last-child');
  await visible('#case-index .options .selected:nth-child(3)');
  assert.match(await p.locator('#case-index dd strong').innerText(), /语义/);
  assert.match(await p.locator('#case-fallback .options .selected').innerText(), /.+/);
  await click(p, '#case-fallback .options a:nth-child(2)');
  await visible('#case-fallback .options .selected:nth-child(2)');
  await p.goBack();
  await visible('#case-index .options .selected:nth-child(3)');
  pass('情境总表检索与条件定位');
  await p.setViewportSize({ width: 390, height: 844 });
  await visit(p, 'doc/story');
  assert.equal(await p.locator('.step-list button').count(), 10);
  await click(p, '[data-step="6"]');
  await click(p, '.coach [data-ev]');
  await visible('#detail pre');
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  pass('移动端步骤列表查证和代码横向滚动容器');
  await p.close();
}
