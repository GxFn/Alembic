import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { sha, json } from './scan.mjs';
const tick = (p) =>
  p.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  );
const snap = async (p, report, name) => {
  await p.mouse.move(5, 5);
  const path = 'proof/reading/after/' + name + '.jpg';
  const jpg = await p.screenshot({ path, quality: 94, type: 'jpeg', animations: 'disabled' });
  report.images[name] = {
    path,
    hash: sha(jpg),
    size: p.viewportSize(),
    before: sha(readFileSync('proof/reading/before/' + name + '.jpg')),
  };
};
const urlOf = (p) => new URL(p.url()).hash;
async function fitPage(p) {
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
    false,
    '整页横向溢出 ' + urlOf(p),
  );
}
async function openDoc(p, url, id) {
  await p.goto(url + '#/doc/' + id);
  const code = (id.endsWith('-files') ? 'F-' : 'G-') + id.split('-')[0];
  await p
    .locator('.crumb .chip')
    .filter({ hasText: new RegExp('^' + code + '$') })
    .waitFor();
  await p.waitForSelector('#diagram[data-ready=yes]');
  await tick(p);
}
export async function shown(p, id) {
  await p.waitForFunction(
    (id) =>
      document.querySelector('#diagram')?.dataset.current === id &&
      document.activeElement?.matches('.wire.selected-wire,.step-list .on'),
    id,
    { timeout: 6000 },
  );
  await tick(p);
  const area = await p.evaluate(() => {
    const list = document.querySelector('.chart.listing');
    const selected = document.querySelector(list ? '.step-list .on' : '.wire.selected-wire .edge-label');
    const r = selected.getBoundingClientRect();
    const c = selected.closest(list ? '.step-list' : '.port').getBoundingClientRect();
    const top = document.querySelector('header').getBoundingClientRect().bottom;
    return {
      x: Math.round(r.x),
      y: Math.round(r.y),
      list: !!list,
      id: document.querySelector('.wire.selected-wire')?.dataset.edge,
      visible:
        r.width > 0 &&
        r.height > 0 &&
        r.top >= Math.max(c.top, top) - 2 &&
        r.bottom <= Math.min(c.bottom, innerHeight) + 2 &&
        r.left >= Math.max(0, c.left) - 2 &&
        r.right <= Math.min(innerWidth, c.right) + 2,
    };
  });
  assert.ok(area.visible, '高亮位置未完整进入视口 ' + id + ' ' + JSON.stringify(area));
  assert.equal(area.id, id);
  return area;
}
async function trace(p, d, c, i, deep = false) {
  const o = c.options[i],
    ev = o.evidence,
    base = '#case-' + c.key;
  const selector = base + ' .options a:nth-child(' + (i + 1) + ')';
  await p.locator(selector).click();
  await p.waitForURL(new RegExp('case=' + c.key + '&choice=' + i + '$'));
  await p.waitForFunction(
    ({ s, expected }) =>
      document.querySelector(s)?.matches('.selected') &&
      document.querySelector('#diagram')?.dataset.trace === expected,
    { s: selector, expected: o.trace.join(' ') },
  );
  const expected = d.graph.edges.find((r) => r.id === ev).refs[o.focus];
  assert.equal(await p.locator(base + ' dd strong').innerText(), o.answer);
  const path = await p.locator('.wire.on-route').evaluateAll((nodes) => nodes.map((n) => n.dataset.edge));
  assert.deepEqual(path.sort(), [...o.trace].sort());
  if (o.halt) {
    assert.equal(await p.locator('.wire.halted').count(), 1);
  }
  await p.locator(base + ' .branch-proof').click();
  await p.waitForSelector('#detail[data-evidence="' + ev + '"] .source-link');
  assert.equal(await p.locator('#detail').getAttribute('data-grade'), o.coverage);
  const href = await p.locator('#detail p .source-link').first().getAttribute('href');
  const link = new URLSearchParams(href.split('?')[1]);
  assert.equal(link.get('path'), expected.path);
  assert.equal(+link.get('line'), expected.line);
  assert.equal(+link.get('end'), expected.end);
  const testLink = p.locator('#detail .assert-link .source-link');
  assert.equal(await testLink.count(), Number(!!o.test));
  if (o.test) {
    const params = new URLSearchParams((await testLink.getAttribute('href')).split('?')[1]);
    assert.equal(params.get('path'), o.test.path);
    assert.equal(+params.get('line'), o.test.line);
    assert.equal(+params.get('end'), o.test.end);
  }
  if (deep) {
    const at = urlOf(p);
    await p.locator('#detail p .source-link').first().click();
    await p.waitForSelector('.source-page[data-source-start="' + expected.line + '"] .source-line.target');
    assert.match(await p.locator('.source-info').innerText(), new RegExp('L' + expected.line));
    await fitPage(p);
    const source = urlOf(p);
    if (o.test) {
      await p.locator('.source-actions .source-link').first().click();
      await p.waitForSelector('.source-page[data-source-start="' + o.test.line + '"]');
      assert.ok((await p.locator('.code-view').first().innerText()).includes(o.test.matcher));
      await fitPage(p);
      await p.goBack();
      await p.waitForURL((u) => u.hash === source);
    }
    await p.locator('[data-return-graph]').first().click();
    await p.waitForURL(/view=graph/);
    await shown(p, ev);
    await p.reload();
    await shown(p, ev);
    assert.ok(urlOf(p).includes('case=' + c.key + '&choice=' + i));
    await p.goBack();
    await p.waitForURL((u) => u.hash === source);
    await p.goBack();
    await p.waitForURL((u) => u.hash === at);
    await p.waitForSelector('#detail[data-evidence="' + ev + '"] pre');
  }
  await p.locator('#detail [data-act=backGraph]').first().click();
  await p.waitForURL(/view=graph/);
  const hit = await shown(p, ev);
  assert.equal(await p.locator('#diagram').getAttribute('data-trace'), o.trace.join(' '));
  return {
    document: d.id,
    case: c.key,
    choice: i,
    edge: ev,
    trace: o.trace,
    grade: o.coverage,
    source: expected.path,
    line: expected.line,
    test: o.test ? [o.test.path, o.test.line] : null,
    hit,
    deep,
  };
}
async function entryChecks(p, url, a, r, width) {
  await p.goto(url + '#/entrypoints');
  await p.waitForSelector('#entry-list a');
  const list = await p.locator('#entry-list a').evaluateAll((xs) => xs.map((x) => x.hash));
  assert.equal(list.length, a.entries.length);
  assert.equal(new Set(list).size, list.length);
  r.uniqueEntries = list.length;
  // 稳定 A 编号与实际声明、处理函数一一对应。读取每个已编译片段，并对四个入口单独操作。
  for (const entry of a.entries) {
    assert.ok(list.includes('#/entry/' + entry.id));
    assert.ok(a.slices[entry.file][entry.line].trim());
    assert.match(a.slices[entry.file][entry.handler], /=>|function/);
  }
  if (width === 1440) {
    for (const entry of a.entries) {
      await p.goto(url + '#/entry/' + entry.id);
      const item = p.locator('[data-entry-id="' + entry.id + '"] .source-grid');
      await item.waitFor();
      const measured = await item.evaluate((node) => ({
        line: Number(node.querySelector('.source-line.target').dataset.line),
        end: Number([...node.querySelectorAll('.source-line')].at(-1).dataset.line),
        overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
      }));
      assert.equal(measured.line, entry.line);
      assert.equal(measured.end, entry.end);
      assert.equal(measured.overflow, 0);
      r.declarations.push({ id: entry.id, ...measured });
    }
    await p.goto(url + '#/entrypoints');
    await p.locator('.library input').waitFor();
  }
  for (const path of [
    'alembic coldstart',
    'alembic rescan',
    '/api/v1/jobs/bootstrap',
    '/api/v1/jobs/rescan',
  ]) {
    const e = a.entries.find((e) => e.path === path);
    await p.locator('.library input').fill(e.path);
    await p.locator('[data-entry="' + e.id + '"]').click();
    await p.waitForSelector('[data-entry-id="' + e.id + '"] .code-view');
    assert.equal(await p.locator('.source-grid .target').getAttribute('data-line'), String(e.line));
    assert.ok(
      (await p.locator('.source-grid .source-line.target code').innerText()).includes(
        e.path.split('/').at(-1).replace('alembic ', ''),
      ),
    );
    await fitPage(p);
    if (width === 1440 && path === 'alembic coldstart') {
      await snap(p, r, 'entry');
    }
    await p.locator('.source-actions a').filter({ hasText: '处理函数' }).first().click();
    await p.waitForSelector('.source-grid [data-line="' + e.handler + '"].target');
    if (e.mount) {
      await p.locator('.source-actions .source-link').click();
      await p.waitForSelector('[data-source-start="' + e.mount + '"]');
      assert.ok((await p.locator('.source-info').innerText()).includes('HttpServer.ts'));
      await p.goBack();
      await p.waitForSelector('.source-grid [data-line="' + e.handler + '"].target');
    }
    if (e.path === 'alembic coldstart' || e.path === '/api/v1/jobs/bootstrap') {
      const cli = e.kind === 'CLI',
        chosen = cli ? '#case-wait' : '#case-accepted';
      const ev = cli ? 'E-02-08' : 'E-07-05';
      await p.locator('.journey-entry').first().click();
      await p.locator(chosen + ' .selected').waitFor();
      await p.locator(chosen + ' .branch-view').click();
      await shown(p, ev);
      const measureScale = () => p.locator('.surface').evaluate((el) => el.getBoundingClientRect().width);
      let zoomWidth = 0;
      if (width >= 1280) {
        const prev = await measureScale();
        await p.locator('[data-act=plus]').click();
        zoomWidth = await measureScale();
        assert.ok(zoomWidth > prev);
      }
      await p.locator('.trace-note button').click();
      await p
        .locator('#detail[data-evidence="' + ev + '"] p .source-link')
        .first()
        .click();
      await p.waitForSelector('.source-page .source-actions .source-link');
      await p.locator('.source-actions .source-link').first().click();
      await p
        .locator('.source-info code')
        .filter({ hasText: cli ? 'test/unit/GenerateTaskManager.test.ts' : 'test/unit/JobsRoute.test.ts' })
        .waitFor();
      const assertion = await p.locator('.source-info code').innerText();
      assert.ok(assertion.includes('test/'));
      await p.locator('[data-return-graph]').click();
      const area = await shown(p, ev);
      if (zoomWidth) {
        assert.ok(Math.abs((await measureScale()) - zoomWidth) < 1, '缩放没有保持');
      }
      r.roundTrips.push({ width, entry: e.id, assertion, edge: ev, area, zoomWidth });
      if (zoomWidth) {
        await p.locator('[data-act=reset]').click();
        await p.waitForSelector('#diagram[data-ready=yes]');
      }
    }
    r.entries.push({ width, id: e.id, decl: e.line, handler: e.handler, end: e.handlerEnd, mount: e.mount });
    await p.goto(url + '#/entrypoints');
    await p.waitForSelector('#entry-list a');
  }
}
export async function checkReading({ newPage, url, atlas, proof }) {
  const result = {
    signature: atlas.signature,
    conditions: [],
    targeted: [],
    images: {},
    entries: [],
    declarations: [],
    roundTrips: [],
    wheel: [],
    status: 'pending',
  };
  mkdirSync('proof/reading/after', { recursive: true });
  const focus = new Set(['02/wait/2', '04/root/2', '14/publish/1', '14/batch/1', '19/cancel/2', '22/cas/1']);
  try {
    for (const [width, height] of [
      [1440, 900],
      [1280, 720],
      [865, 900],
      [390, 844],
    ]) {
      const p = await newPage(width, height);
      await p.goto(url + '#/home');
      await p.locator('.hero').waitFor();
      if ([1280, 865].includes(width)) {
        await p.locator('[data-act=theme]').click();
      }
      await entryChecks(p, url, atlas, result, width);
      await p.goto(url + '#/file?path=bin%2Fcli.ts');
      await p.waitForSelector('.library [data-ready=yes] [data-team]');
      const cli = p.locator('.vertex[data-node="bin/cli.ts"]');
      const rect = await cli.boundingBox();
      assert.ok(
        rect.y >= 0 && rect.y + rect.height < height && rect.x >= 0 && rect.x + rect.width < width,
        'cli.ts 初始视野缺入口 ' + width,
      );
      await p.locator('[data-team="工作区包"]').click();
      await p.waitForSelector('[data-ready=yes] .vertex[data-node^="@alembic/"]');
      await p.locator('[data-act=reset]').click();
      await p.waitForSelector('.class-tabs .on[data-team="启动与分派"]');
      await fitPage(p);
      await openDoc(p, url, '02-files');
      await p.locator('#diagram').evaluate((e) => e.scrollIntoView({ block: 'center' }));
      await tick(p);
      if (width === 1440) {
        await snap(p, result, 'files');
      }
      const box = await p.locator('.port').boundingBox();
      await p.mouse.move(box.x + 45, box.y + 55);
      const zoom = () =>
        p.evaluate(() => [window.scrollY, document.querySelector('.surface').getBoundingClientRect().width]);
      const before = await zoom();
      await p.mouse.wheel(0, 140);
      await p.waitForFunction((y) => window.scrollY !== y, before[0]);
      const normal = await zoom();
      assert.equal(before[1], normal[1]);
      await p.locator('.port').hover();
      await p.keyboard.down('Control');
      await p.mouse.wheel(0, 105);
      await p.keyboard.up('Control');
      await p.waitForFunction(
        (w) => document.querySelector('.surface').getBoundingClientRect().width < w,
        normal[1],
      );
      const modified = await zoom();
      await p.keyboard.down('Meta');
      await p.mouse.wheel(0, -105);
      await p.keyboard.up('Meta');
      await p.waitForFunction(
        (w) => document.querySelector('.surface').getBoundingClientRect().width > w,
        modified[1],
      );
      result.wheel.push({ width, before, normal, modified, meta: await zoom() });
      await p.locator('[data-act=reset]').click();
      await p.waitForSelector('[data-ready=yes]');
      await openDoc(p, url, '11-files');
      await p.locator('#diagram').evaluate((e) => e.scrollIntoView({ block: 'start' }));
      await tick(p);
      const inlet = await p.locator('.vertex[data-node$="/ColdStartWorkflow.ts"]').first().boundingBox();
      const port = await p.locator('.port').boundingBox();
      assert.ok(
        inlet.x >= port.x - 1 && inlet.x + inlet.width <= port.x + port.width + 1,
        '入口未显示 ' + width,
      );
      if (width === 390) {
        result.mobile = inlet;
        await snap(p, result, 'mobile');
      }
      await fitPage(p);
      for (const d of atlas.docs) {
        if (!d.graph.cases.length) {
          continue;
        }
        const targets = d.graph.cases
          .flatMap((c) => c.options.map((o, i) => [c, i, focus.has(d.id + '/' + c.key + '/' + i)]))
          .filter((x) => width === 1440 || x[2]);
        if (!targets.length) {
          continue;
        }
        await openDoc(p, url, d.id);
        for (const [c, i, deep] of targets) {
          try {
            const row = await trace(p, d, c, i, deep);
            if (width === 1440) {
              result.conditions.push(row);
            }
            if (deep) {
              result.targeted.push({ width, ...row });
              if (d.id === '02' && width === 1280) {
                await snap(p, result, 'return720');
              }
              if (d.id === '02' && width === 1440) {
                await snap(p, result, 'return');
              }
            }
            await fitPage(p);
          } catch (err) {
            console.error('情境核对失败', width, d.id, c.key, i, urlOf(p).slice(0, 140));
            throw err;
          }
        }
      }
      console.log('条件查证与回图通过', width, result.conditions.length, result.targeted.length);
      await p.close();
    }
    assert.equal(result.conditions.length, 104);
    assert.equal(result.targeted.length, 24);
    assert.equal(result.roundTrips.length, 8);
    assert.equal(result.declarations.length, atlas.entries.length);
    result.status = 'pass';
    json('proof/reading/report.json', result);
    proof.reading = sha(readFileSync('proof/reading/report.json'));
  } finally {
    json('.tmp/reading-attempt.json', result);
  }
}
