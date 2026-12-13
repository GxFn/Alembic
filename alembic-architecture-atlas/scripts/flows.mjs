import assert from 'node:assert/strict';
import { files, source, symbolAt, scopeAt, assertion, fingerprint, baselineCommit } from './facts.mjs';
import { bootstrap, cancel } from '../flows/start.mjs';
import { rescan, schedule } from '../flows/rescan.mjs';
import { batch, strict } from '../flows/publish.mjs';
import { search, semantic } from '../flows/search.mjs';
const catalog = [bootstrap, cancel, rescan, schedule, batch, strict, search, semantic];
// 文件短名只允许唯一匹配。所有断言以 AST 定位，普通代码与夹具的符号、作用域也从同一份源码取得。
const paths = Object.keys(files);
function pathOf(key) {
  const matches = paths.filter(
    (p) =>
      (p.startsWith('test/') ? '!' : '') +
        p
          .split('/')
          .at(-1)
          .replace(/(\.integration)?(\.test)?\.ts$/, '') ===
      key,
  );
  assert.equal(matches.length, 1, key + ' ' + matches);
  return matches[0];
}
function refs(spec, edge) {
  return spec.split(' ').map((piece) => {
    if (piece.startsWith('@')) {
      return edge.refs[Number(piece.slice(1))];
    }
    const [key, range] = piece.split(':'),
      path = pathOf(key),
      [line, end = line] = range.split('-').map(Number);
    assert(line > 0 && end >= line && end <= source(path).length, piece + ' 位置越界 ' + source(path).length);
    const ref = { path, line, end, symbol: symbolAt(path, line, end) };
    return { ...ref, scope: scopeAt(ref, true) };
  });
}
function tests(spec) {
  if (!spec) {
    return [];
  }
  assert(/^[=~]/.test(spec), spec);
  return spec
    .slice(1)
    .split(' ')
    .flatMap((part) => {
      const [file, positions] = part.split(':');
      return positions.split(',').map((line) => {
        const anchor = assertion(pathOf('!' + file), Number(line));
        // 原图上保留简短标签。独立查证页需要完整的用例题名，便于逐字搜索。
        const symbol = symbolAt(anchor.path, anchor.line, anchor.end);
        return { ...anchor, owner: scopeAt({ ...anchor, symbol }, true) };
      });
    });
}
export function compileFlows(docs, entries) {
  const edges = new Map(docs.flatMap((d) => (d.graph.edges || []).map((e) => [e.id, { d, e }])));
  const links = [];
  const flows = catalog.map((group) => {
    const scenes = group.scenes.map((scene) => {
      assert(
        group.scenes.some((o) => o.id === scene.peer && o !== scene),
        scene.id,
      );
      let fields = {};
      const steps = scene.steps.map(
        (
          {
            edge,
            title,
            caller,
            worker,
            rule,
            changes,
            sources,
            test,
            limit,
            contract,
            caseRef,
            entry = scene.entry,
          },
          i,
        ) => {
          const key = [group.id, scene.id, i + 1].join('/');
          const found = edges.get(edge.toUpperCase());
          assert(found, key + ' ' + edge);
          const { d, e } = found;
          assert(!entry || entries.some((a) => a.id === entry), key + ' 入口');
          if (caseRef) {
            const [name, n] = caseRef.split('/');
            assert.equal(
              d.graph.cases.find((c) => c.key === name)?.options[Number(n)]?.evidence,
              e.id,
              key + ' 分支不匹配 ' + caseRef,
            );
          }
          const grade = test ? (test.startsWith('=') ? '直接断言' : '间接覆盖') : '仅源码推导';
          const proof = { source: refs(sources, e), contract: refs(contract, e), test: tests(test) };
          const anchors = Object.values(proof).flat();
          fields = { ...fields, ...changes };
          assert(limit && rule && title && caller && worker && Object.keys(changes).length, key);
          links.push({
            key,
            title,
            edge: e.id,
            caseRef: caseRef || null,
            entry,
            grade,
            limit,
            anchors: anchors.map((r) => r.path + ':' + r.line + '-' + r.end),
            fingerprint: fingerprint(anchors.map((a) => a.path)),
          });
          return {
            edge: e.id,
            doc: d.id,
            relation: e.label,
            caseRef,
            entry,
            title,
            caller,
            worker,
            rule,
            changes,
            grade,
            limit,
            proof,
          };
        },
      );
      const focus = scene.focus
        ? steps.findIndex((x) => x.edge === 'E-' + scene.focus.toUpperCase())
        : steps.length - 1;
      assert(focus >= 0, scene.id);
      return { ...scene, steps, focus, fields };
    });
    return { ...group, scenes };
  });
  const count = flows.flatMap((g) => g.scenes).length;
  const ledger = { baselineCommit, groups: flows.length, scenes: count, steps: links.length, links };
  console.log('业务推演', flows.length, '组', count, '例', links.length, '个步骤');
  return { flows, ledger };
}
