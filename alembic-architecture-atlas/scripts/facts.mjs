import ts from 'typescript';
import { load, sha, hashes, scan, context } from './scan.mjs';
export const { files, edges, asserts, other } = scan();
export const baselineCommit = '515db00eec92c5912753133a61e89832be0c5c80';
export const version = JSON.parse(load('../package.json')).version;
const src = new Map();
export function source(f) {
  if (!hashes[f]) {
    throw Error('超出基线 ' + f);
  }
  if (!src.has(f)) {
    src.set(f, load('../' + f).split(/\r?\n/));
  }
  return src.get(f);
}
const trees = new Map();
// 锚点以真实语法单元为准，优先使用覆盖当前行的最内层方法或声明。
export function symbolAt(f, line, end = line) {
  if (f.endsWith('.json')) {
    const key = source(f)[line - 1].match(/"([^"]+)"\s*:/)?.[1];
    if (!key) {
      throw Error(f + ':' + line + ' 无配置键');
    }
    return { name: key, line, kind: 'JSON key' };
  }
  if (!trees.has(f)) {
    trees.set(f, ts.createSourceFile(f, source(f).join('\n'), ts.ScriptTarget.Latest, true));
  }
  const sf = trees.get(f);
  if (!sf) {
    throw Error('找不到 AST ' + f);
  }
  let owner, first;
  const pos = (n) => sf.getLineAndCharacterOfPosition(n).line + 1;
  function walk(n) {
    if (pos(n.end) < line || pos(n.getStart()) > end) {
      return;
    }
    if (!first && ts.isIdentifier(n) && pos(n.getStart()) >= line) {
      first = { name: n.text, line: pos(n.getStart()), kind: '引用' };
    }
    if (
      (ts.isFunctionLike(n) ||
        ts.isClassDeclaration(n) ||
        ts.isInterfaceDeclaration(n) ||
        ts.isTypeAliasDeclaration(n) ||
        ts.isVariableDeclaration(n)) &&
      n.name &&
      ts.isIdentifier(n.name) &&
      pos(n.getStart()) <= line &&
      pos(n.end) >= line
    ) {
      owner = { name: n.name.text, line: pos(n.name.getStart()), kind: ts.SyntaxKind[n.kind] };
    }
    ts.forEachChild(n, walk);
  }
  walk(sf);
  if (!owner && !first) {
    throw Error(f + ':' + line + '-' + end + ' 没有可定位符号');
  }
  return owner || first;
}
// symbolAt 核实作者所引的最小符号，scopeAt 补充其业务归属。例如 raw 变量位于 coldstart 回调。
export function scopeAt(ref, fullName = false) {
  const sf = trees.get(ref.path);
  if (!sf) {
    return ref.symbol.name;
  }
  const pos = (n) => sf.getLineAndCharacterOfPosition(n).line + 1;
  let owner;
  function visit(n) {
    if (owner || pos(n.end) < ref.line || pos(n.getStart()) > ref.end) {
      return;
    }
    if (ts.isIdentifier(n) && pos(n.getStart()) >= ref.line) {
      const ctx = context(n, fullName);
      if (ctx !== '模块顶层') {
        owner = ctx;
      }
    }
    ts.forEachChild(n, visit);
  }
  visit(sf);
  return owner || ref.symbol.name;
}
export function assertion(f, l) {
  const t = asserts[f]?.find((a) => a.line === l);
  if (!t) {
    throw Error('没有匹配断言 ' + f + ':' + l);
  }
  return { path: f, ...t };
}
export function fingerprint(paths) {
  return sha(
    [...new Set(paths)]
      .sort()
      .map((f) => f + ':' + hashes[f])
      .join('\n'),
  );
}
export const unique = (a) => [...new Set(a)];
export const depEdges = (paths) => edges.filter((e) => paths.includes(e.from) && paths.includes(e.to));
export function meta(graph, selected) {
  const sourcePaths = unique(
    graph.edges.flatMap((e) => e.refs.map((s) => s.path)).concat(selected.filter((s) => hashes[s])),
  );
  const testPaths = unique(
    [...graph.edges, ...graph.cases.flatMap((c) => c.options)].flatMap((e) => (e.test ? [e.test.path] : [])),
  );
  const schemaPaths = unique([
    ...sourcePaths.filter((f) => /types|[Ss]chema|[Cc]ontract|ServiceMap|\\.d\.ts|\.json$/.test(f)),
    ...graph.contracts,
  ]);
  const paths = [...sourcePaths, ...schemaPaths, ...testPaths];
  return {
    verifiedAt: '2026-12-12',
    baselineCommit,
    sourcePaths,
    schemaPaths,
    testPaths,
    refreshTriggers: [
      '入口与分派变化',
      '入参、状态或恢复条件变化',
      '断言变化',
      graph.viewType + '所引路径或导入变化',
    ],
    sourceFingerprint: fingerprint(paths),
  };
}
export function excerpt(f, start, end) {
  return source(f)
    .slice(start - 1, end)
    .map((l) =>
      l
        .replace(/\bsk-[A-Za-z0-9_-]{12,}/g, '<redacted>')
        .replace(/\/Users\/(?=['"\s]|$)/g, '~/')
        .replace(
          /(apiKey|secret|accessToken|password|authorization)\s*[:=]\s*(['"])[^'"]+\2/gi,
          "$1: '<redacted>'",
        )
        .replace(/\/Users\/[^/'"\s]+/g, '~')
        .replace(/\b[\w.-]+@[\w.-]+\.\w+\b/g, '<redacted>'),
    )
    .join('\n');
}
