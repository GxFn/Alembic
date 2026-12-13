import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { json, sha, load } from './scan.mjs';
import { shown } from './reading.mjs';

// 与推演数据分开维护的验收样本。固定首个可观察差异、终点、关键字段，防止数据和组件一起误改。
const expected = {
  bootstrap: {
    wait: [1, 7, '02-08', 'CLI 统计', '1 succeeded, 1 failed'],
    http: [1, 9, '19-06', 'job.status', 'completed'],
    quick: [1, 4, '11-05', '维度派发', '未执行'],
    skip: [6, 7, '02-08', 'task.result.reason', 'ai-unavailable'],
    failed: [8, 9, '19-07', 'job.status', 'failed'],
    refused: [3, 3, '10-03', '重置', '未进入'],
  },
  cancel: {
    late: [2, 6, '19-10', 'completed / failed / cancelled', '0 / 0 / 2'],
    normal: [2, 5, '19-02', 'completed / failed / cancelled', '2 / 0 / 0'],
    leave: [2, 5, '19-02', '取消请求', '未发送'],
  },
  rescan: {
    body: [2, 5, '12-05', 'changedFiles', '[]'],
    added: [2, 5, '12-05', 'added', 'retry.ts'],
    deleted: [2, 5, '12-05', 'deleted', 'store.ts'],
  },
  schedule: {
    skip: [3, 4, 'J2-05', '传给派发器', '[] · 未调用'],
    wait: [3, 4, 'J2-05', '传给派发器', 'api · ui'],
  },
  batch: {
    zero: [3, 4, '14-08', 'successCount', '0'],
    one: [3, 4, '14-09', 'successCount', '1'],
    both: [3, 4, '14-07', 'successCount', '2'],
  },
  strict: {
    lost: [3, 3, '22-03', 'PUBLIC_CAS_PREPARED', '未写入'],
    ok: [3, 5, '22-05', '执行结果', 'FINALIZED'],
  },
  search: {
    hit: [2, 2, '21-02', '编号核验', '首项命中 se-1'],
    absent: [2, 2, '21-02', '编号核验', '不含 se-5'],
    empty: [2, 2, '21-06', 'total', '0'],
  },
  semantic: {
    sparse: [2, 2, '16-04', 'actualMode', 'auto(sparse-rrf,conf=0.82)'],
    vector: [2, 2, '16-04', 'vectorUsed', 'true'],
    legacy: [2, 3, '16-06', 'totalResults', '0'],
  },
};
const scene = (g, a) => `.flows[data-group="${g}"][data-scene="${a}"]`;
const here = (p) => new URL(p.url()).hash;
const wait = (p, selector) => p.locator(selector).first().waitFor();
const click = async (p, selector) => p.locator(selector).first().click({ timeout: 5500 });
async function fit(p) {
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, here(p));
}
async function snap(p, r, name) {
  await p.mouse.move(1, 1);
  const path = 'proof/flows/' + name + '.jpg';
  const hash = sha(await p.screenshot({ path, type: 'jpeg', quality: 93, animations: 'disabled' }));
  r.images.push({
    path,
    hash,
    ...p.viewportSize(),
    theme: await p.locator('html').getAttribute('data-theme'),
  });
}
async function selectTab(p, t) {
  await click(p, '[data-tab="' + t + '"]');
  await wait(p, '[data-tab="' + t + '"][aria-current=true]');
}
async function moment(p, i) {
  await click(p, '[data-moment="' + i + '"]');
  await wait(p, '[aria-current=step][data-moment="' + i + '"]');
}
async function audit(p, atlas, r) {
  for (const g of atlas.flows) {
    await click(p, '[data-group-link="' + g.id + '"]');
    await wait(p, '.flows[data-group="' + g.id + '"]');
    for (const a of g.scenes) {
      await click(p, '[data-scene-link="' + a.id + '"]');
      await wait(p, scene(g.id, a.id));
      const [first, length, edge, key, value] = expected[g.id][a.id];
      const state = await p.evaluate(() => {
        const el = (s) => document.querySelector(s);
        const rows = Array.from(document.querySelectorAll('.field-row:not(.field-heading)')).map((node) => [
          node.firstElementChild.firstChild.textContent.trim(),
          node.children[1].textContent,
          node.children[2].textContent,
          node.classList.contains('diff'),
        ]);
        const steps = Array.from(document.querySelectorAll('[data-moment]'));
        return {
          peer: el('.flows').dataset.against,
          first: +el('[data-first]').dataset.first,
          last: steps.at(-1).textContent,
          actual: steps.length,
          rows,
          verdict: el('.flow-summary strong').innerText,
        };
      });
      const b = g.scenes.find((x) => x.id === a.peer);
      assert.equal(state.peer, b.id);
      assert.equal(state.first, first, here(p));
      assert.equal(state.actual, length);
      assert.match(state.last, /终点/);
      assert.equal(state.verdict, a.verdict);
      assert.equal(a.fields[key], value);
      for (const which of ['inputs', 'fields']) {
        for (const field of new Set([...Object.keys(a[which]), ...Object.keys(b[which])])) {
          const x = a[which][field],
            y = b[which][field];
          assert.ok(
            state.rows.some(
              ([k, l, v, changed]) =>
                k === field && l === (x ?? '未涉及') && v === (y ?? '未涉及') && changed === (x !== y),
            ),
            g.id + '/' + a.id + ' ' + field,
          );
        }
      }
      const samples = [];
      for (const [i, m] of a.steps.entries()) {
        await moment(p, i);
        const cell = await p.evaluate(() => {
          const el = (s) => document.querySelector(s);
          const selected = el('[aria-current=step]');
          const r = selected.getBoundingClientRect(),
            t = el('.time-overflow').getBoundingClientRect();
          return {
            edge: el('[data-selected]').dataset.selected,
            rule: el('.moment-info p').textContent,
            head: selected.querySelector('b').textContent,
            caller: selected.children[1].textContent,
            worker: selected.children[2].textContent,
            tag: selected.lastElementChild.textContent,
            inView: r.x >= t.x - 1 && r.right <= t.right + 1,
            graph: el('[data-original]').hash,
            entry: el('[data-declaration]')?.hash,
            handler: el('[data-handler]')?.hash,
          };
        });
        assert.ok(cell.inView, here(p));
        assert.equal(cell.edge, m.edge);
        assert.equal(cell.rule, m.rule);
        assert.equal(cell.caller, m.caller);
        assert.equal(cell.worker, m.worker);
        assert.equal(cell.tag.includes('首次分歧'), i + 1 === first);
        assert.equal(cell.tag.includes('终点'), i + 1 === length);
        assert.equal(new URLSearchParams(cell.graph.split('?')[1]).get('ev'), m.edge);
        if (m.entry) {
          assert.ok(cell.entry.startsWith('#/entry/' + m.entry));
          assert.ok(cell.handler.endsWith('at=handler'));
        }
        for (const tab of ['source', 'contract', 'test']) {
          await selectTab(p, tab);
          const actual = await p.locator('.flow-code .source-link').evaluateAll((links) =>
            links.map((a) => {
              const q = new URLSearchParams(a.hash.split('?')[1]);
              return [q.get('path'), Number(q.get('line')), Number(q.get('end')), q.get('from')];
            }),
          );
          assert.deepEqual(
            actual,
            m.proof[tab].map((x) => [x.path, x.line, x.end, here(p)]),
            here(p),
          );
          if (!actual.length) {
            assert.match(await p.locator('.flow-evidence').innerText(), /没有定位到/);
          }
        }
        samples.push({ edge: cell.edge, grade: m.grade, anchors: Object.values(m.proof).flat().length });
      }
      assert.equal(samples.at(-1).edge, 'E-' + edge);
      await fit(p);
      r.scenes.push({
        group: g.id,
        scene: a.id,
        peer: b.id,
        first,
        length,
        edge: 'E-' + edge,
        key,
        value,
        samples,
      });
    }
    console.log('✓ 推演', g.name, g.scenes.length);
  }
}
async function roundTrip(p, url, r, width) {
  const mobile = width === 390;
  await p.goto(url + '#/entrypoints');
  await wait(p, '#entry-list a');
  const entry = mobile ? 'A-b14c904f2941' : 'A-59b655bae6b8';
  await click(p, '#entry-list a[href="#/entry/' + entry + '"]');
  await click(p, '[data-to-flow][href*="bootstrap/"]');
  await wait(p, scene('bootstrap', mobile ? 'http' : 'wait'));
  await moment(p, mobile ? 2 : 3);
  await selectTab(p, 'source');
  await click(p, '.flow-code .source-link');
  await wait(p, '.source-page[data-source-start="' + (mobile ? 137 : 309) + '"]');
  await click(p, '.flow-cross [data-handler]');
  await wait(p, '[data-entry-id="' + entry + '"]');
  assert.match(here(p), /at=handler/);
  await click(p, '.source-actions a:first-child');
  await p.waitForURL((u) => !u.hash.includes('at=handler'));
  await click(p, '.flow-cross .source-link:last-child');
  await wait(p, '.source-page[data-source-start="' + (mobile ? 586 : 117) + '"]');
  await fit(p);
  await click(p, '.flow-back');
  await wait(p, '[data-tab="test"][aria-current=true]');
  assert.equal(await p.locator('[aria-current=step]').getAttribute('data-moment'), String(mobile ? 2 : 3));
  await click(p, '[data-scene-link=http]');
  await moment(p, 8);
  await p.keyboard.press('Home');
  await wait(p, '[aria-current=step][data-moment="0"]');
  await p.keyboard.press('End');
  await wait(p, '[aria-current=step][data-moment="8"]');
  await fit(p);
  await p.keyboard.press('ArrowLeft');
  await wait(p, '[aria-current=step][data-moment="7"]');
  await p.goBack();
  await wait(p, '[aria-current=step][data-moment="8"]');
  await p.goto(url + '#/doc/19');
  await click(p, '.topic-flows a[href*="/cancel/"]');
  await wait(p, scene('cancel', 'late'));
  await moment(p, 3);
  await selectTab(p, 'test');
  const ref = here(p);
  // 在专用浏览器页内截获写入值，避免覆盖本机剪贴板。
  await p.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text) => {
          window.sharedFlow = text;
        },
      },
    }),
  );
  await click(p, '[data-share]');
  assert.equal(await p.evaluate(() => window.sharedFlow), p.url());
  await p.reload();
  await wait(p, scene('cancel', 'late') + ' [data-tab=test][aria-current=true]');
  assert.equal(here(p), ref);
  await click(p, '.time-head button');
  await click(p, '.flow-code .source-link');
  await wait(p, '.source-page[data-source-start="62"]');
  await p.goBack();
  await wait(p, '[aria-current=step][data-moment="3"]');
  assert.equal(here(p), ref);
  await click(p, '[data-original]');
  const late = await shown(p, 'E-19-10');
  await click(p, '.flow-back');
  await wait(p, scene('cancel', 'late'));
  assert.equal(here(p), ref);
  await click(p, '[data-swap]');
  await wait(p, scene('cancel', 'normal') + ' [data-selected="E-13-07"]');
  assert.match(await p.locator('.changes').innerText(), /created: 1/);
  await click(p, '[data-swap]');
  await wait(p, scene('cancel', 'late') + ' [data-selected="E-19-10"]');
  assert.equal(here(p), ref);
  for (const query of ['summary.completed', '取消后还会采纳', 'ai-unavailable', '先取消，后到达']) {
    await click(p, '[data-act=flow-search]');
    await p.fill('dialog input', query);
    await wait(p, '#hits a[href^="#/flows/"]');
    await p.keyboard.press('Escape');
    await p.locator('dialog').waitFor({ state: 'hidden' });
  }
  await p.keyboard.press('Control+k');
  await p.fill('dialog input', 'KNOWLEDGE_WRITE_RECEIPT_UNAVAILABLE');
  await click(p, '#hits a[href*="/strict/lost/"]');
  await wait(p, scene('strict', 'lost'));
  await selectTab(p, 'test');
  assert.equal(await p.locator('.flow-code').count(), 4);
  await click(p, '.flow-code:last-of-type summary');
  await click(p, '.flow-code:last-of-type .source-link');
  await wait(p, '.source-page[data-source-start="126"]');
  await click(p, '.flow-back');
  await wait(p, scene('strict', 'lost'));
  await click(p, '[data-original]');
  const strict = await shown(p, 'E-22-03');
  await click(p, '.flow-back');
  await wait(p, scene('strict', 'lost'));
  await fit(p);
  await click(p, '[data-act=flow-search]');
  await p.fill('dialog input', 'E-14-08');
  await p.keyboard.press('Enter');
  await wait(p, scene('batch', 'zero'));
  await selectTab(p, 'test');
  await click(p, '.flow-code .source-link');
  await wait(p, '.source-page[data-source-start="163"]');
  await click(p, '.flow-back');
  await wait(p, scene('batch', 'zero'));
  await click(p, '[data-original]');
  const batch = await shown(p, 'E-14-08');
  await click(p, '.flow-back');
  await wait(p, scene('batch', 'zero'));
  if (mobile) {
    await p.selectOption('.flow-choose select', { index: 2 });
    await wait(p, scene('rescan', 'body'));
    await click(p, '[aria-label=下一组]');
    await wait(p, scene('schedule', 'skip'));
    await click(p, '[aria-label=上一组]');
    await wait(p, scene('rescan', 'body'));
    await p.selectOption('.versus select', { index: 1 });
    await wait(p, '.flows[data-against=deleted]');
    await p.reload();
    await wait(p, '.flows[data-against=deleted]');
  }
  r.roundTrips.push({ width, entry, late, strict, batch, restored: ref });
}
export async function checkFlows({ newPage, url, atlas, proof }) {
  mkdirSync('proof/flows', { recursive: true });
  const r = { signature: atlas.signature, scenes: [], roundTrips: [], images: [] };
  for (const [w, h] of [
    [1440, 900],
    [390, 844],
    [865, 900],
    [1280, 720],
  ]) {
    const p = await newPage(w, h);
    try {
      await p.goto(url + '#/home');
      await click(p, '.home-flow');
      await wait(p, '.flows');
      if (w === 1440) {
        await audit(p, atlas, r);
      }
      if (w === 1440 || w === 390) {
        await roundTrip(p, url, r, w);
      }
      for (const theme of ['light', 'dark']) {
        const path = {
          1440: 'bootstrap/wait',
          1280: 'strict/lost/E-22-03?against=ok&at=3&proof=test',
          865: 'bootstrap/http',
          390: 'cancel/late/E-19-10?against=normal&at=4&proof=test',
        }[w];
        await p.goto(url + '#/flows/' + path);
        await wait(p, '[aria-current=step]');
        if ((await p.locator('html').getAttribute('data-theme')) !== theme) {
          await click(p, '[data-act=theme]');
        }
        await fit(p);
        if (w === 1280) {
          await click(p, '.time-head button');
        }
        await snap(p, r, w + '-' + theme);
        if (w === 390 || w === 1440) {
          await click(p, '[data-swap]');
          await wait(p, scene(w === 390 ? 'cancel' : 'bootstrap', w === 390 ? 'normal' : 'http'));
          await fit(p);
          await click(p, '[data-swap]');
          await fit(p);
        }
      }
      console.log('✓ 双主题', w);
    } catch (e) {
      console.error('推演中止于', here(p));
      throw e;
    } finally {
      await p.close();
    }
  }
  r.status = 'pass';
  json('proof/flows/report.json', r);
  proof.flows = sha(load('proof/flows/report.json'));
  proof.interactions.push('业务推演全部步骤与证据、双轨互换和原图回跳');
}
