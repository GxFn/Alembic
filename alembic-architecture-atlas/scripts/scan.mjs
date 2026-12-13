import ts from 'typescript';
import { readFileSync as read, existsSync, writeFileSync as write, mkdirSync } from 'node:fs';
import { posix as p, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

export const sha = (s) => createHash('sha256').update(s).digest('hex');
export const json = (f, d) => write(f, JSON.stringify(d, null, 2) + '\n');
export const load = (f) => read(f, 'utf8');
export const git = (...args) => execFileSync('git', args, { cwd: '..', encoding: 'utf8' }).trim();
const pkg = JSON.parse(load('../package.json'));
export const inventory = git(
  'ls-files',
  'lib',
  'bin',
  'scripts',
  'test',
  'config',
  'docs',
  'skills',
  'templates',
  'resources',
  'package*.json',
  'tsconfig*.json',
  'vitest*.ts',
)
  .split('\n')
  .sort();
export const hashes = Object.fromEntries(inventory.map((f) => [f, sha(read('../' + f))]));
const paths = inventory.filter((f) => /\.[mc]?[jt]sx?$/.test(f));
const set = new Set(paths);
// 仅解析宿主文件。NodeNext 的 .js 映射回 .ts，保留工作区包的公共子路径。
function lookup(f, s) {
  let name = s;
  if (s.startsWith('#')) {
    const alias = Object.keys(pkg.imports).find((k) => s.startsWith(k.split('*')[0]));
    if (!alias) {
      throw Error('未知别名 ' + s);
    }
    name = p.normalize(pkg.imports[alias]['alembic-dev'].replace('*', s.slice(alias.indexOf('*'))));
  } else if (s.startsWith('.')) {
    name = p.join(p.dirname(f), s);
  } else {
    return s;
  }
  const resolved = [name, name.replace(/\.([mc]?)js$/, '.$1ts'), name + '.ts', name + '/index.ts'].find((t) =>
    set.has(t),
  );
  if (!resolved && !inventory.includes(name)) {
    return 'unresolved:' + name;
  }
  return resolved || name;
}
// 用调用表达式的接收者和方法名识别回调。匹配整段文本会把 --wait、
// --commit 里的 it 识别成测试名，也会把 limit/emit 内的嵌套函数放错层级。
const commandGroups = new WeakMap();
function commandContext(call) {
  const sf = call.getSourceFile();
  let groups = commandGroups.get(sf);
  function command(node) {
    while (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const access = node.expression;
      if (access.name.text === 'command' && node.arguments[0] && ts.isStringLiteralLike(node.arguments[0])) {
        const prefix = groups.get(access.expression.getText());
        if (prefix !== undefined) {
          return (prefix + ' ' + node.arguments[0].text).trim();
        }
      }
      node = access.expression;
    }
    return undefined;
  }
  if (!groups) {
    groups = new Map([['program', 'alembic']]);
    for (const stmt of sf.statements) {
      if (!ts.isVariableStatement(stmt)) {
        continue;
      }
      for (const d of stmt.declarationList.declarations) {
        const name = d.initializer && command(d.initializer);
        if (name) {
          groups.set(d.name.getText(), name);
        }
      }
    }
    commandGroups.set(sf, groups);
  }
  return command(call);
}
function callbackContext(call, fullName = false) {
  const callee = call.expression;
  const arg = call.arguments[0];
  const label = arg && ts.isStringLiteralLike(arg) ? arg.text : null;
  if (ts.isPropertyAccessExpression(callee)) {
    const method = callee.name.text,
      receiver = callee.expression.getText();
    if (method === 'action') {
      return commandContext(call);
    }
    if (receiver === 'router' || receiver === 'this.app') {
      return label ? receiver + '.' + method + ' ' + label : receiver + '.' + method;
    }
    if (label && ['singleton', 'register', 'on', 'once', 'subscribe'].includes(method)) {
      return receiver + '.' + method + ' ' + label;
    }
  }
  // it.each(...) 和 describe.runIf(...) 的第一层调用持有数据，外层才提供用例名称。
  let head = callee;
  while (ts.isCallExpression(head) || ts.isPropertyAccessExpression(head)) {
    head = head.expression;
  }
  if (ts.isIdentifier(head) && ['it', 'test', 'describe'].includes(head.text) && label) {
    return head.text + ' ' + (fullName ? label : label.slice(0, 60));
  }
}
export function context(node, fullName = false) {
  for (let a = node; a; a = a.parent) {
    if (ts.isFunctionLike(a) || ts.isClassDeclaration(a)) {
      if (a.name) {
        return a.name.getText();
      }
      if (ts.isConstructorDeclaration(a)) {
        return a.parent.name?.getText() + '.constructor';
      }
      if (ts.isVariableDeclaration(a.parent) || ts.isPropertyAssignment(a.parent)) {
        return a.parent.name.getText();
      }
      if (ts.isCallExpression(a.parent)) {
        const label = callbackContext(a.parent, fullName);
        if (label) {
          return label;
        }
      }
    }
  }
  return '模块顶层';
}
function usage(node, typeOnly) {
  if (typeOnly) {
    return '类型';
  }
  let n = node;
  while (n.parent && (ts.isPropertyAccessExpression(n.parent) || ts.isNonNullExpression(n.parent))) {
    n = n.parent;
  }
  if (ts.isCallExpression(n.parent) && n.parent.expression === n) {
    return '调用';
  }
  if (ts.isNewExpression(n.parent) && n.parent.expression === n) {
    return '构造';
  }
  if (ts.isExportSpecifier(n.parent)) {
    return '导出';
  }
  for (let a = n.parent; a && !ts.isStatement(a); a = a.parent) {
    if (ts.isTypeNode(a) && !ts.isExpressionWithTypeArguments(a)) {
      return '类型';
    }
  }
  return '引用';
}

export function scan() {
  const key = sha(JSON.stringify(hashes) + sha(load('scripts/scan.mjs')) + ts.version);
  mkdirSync('.tmp', { recursive: true });
  const cache = '.tmp/ast-' + key + '.json';
  if (existsSync(cache)) {
    return JSON.parse(load(cache));
  }
  const files = {},
    edges = [],
    asserts = {},
    other = [];
  const program = ts.createProgram(
    paths.map((f) => resolve('..', f)),
    { noResolve: true, allowJs: true, noLib: true, types: [], target: ts.ScriptTarget.ESNext },
  );
  const checker = program.getTypeChecker();
  for (const f of paths) {
    const sf = program.getSourceFile(resolve('..', f));
    if (sf.parseDiagnostics.length) {
      throw Error(f + ' 无法解析');
    }
    const symbols = new Map(),
      defs = [],
      imports = [],
      refs = [],
      line = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
    const section = f.startsWith('test/')
      ? '测试'
      : f.startsWith('bin/')
        ? '入口'
        : f.startsWith('scripts/')
          ? '构建脚本'
          : /infrastructure|repository/.test(f)
            ? '存储与设施'
            : /tools|sandbox|platform/.test(f)
              ? '工具'
              : /shared|types|generated/.test(f)
                ? '共享合同'
                : /injection|daemon|recipe-pipeline/.test(f)
                  ? '应用编排'
                  : '宿主服务';
    files[f] = { path: f, section, defs, lines: sf.getLineAndCharacterOfPosition(sf.end).line + 1 };
    function add(node, mod, style, parts = [], continuation) {
      if (!mod || !ts.isStringLiteralLike(mod)) {
        other.push({ f, line: line(node), style, expr: mod?.getText().slice(0, 110) || '空参数' });
        return;
      }
      const to = lookup(f, mod.text);
      const member = parts.map(([n, local, type]) => ({
        name: n,
        local: local?.getText(),
        type: !!type,
        uses: [],
      }));
      const e = {
        from: f,
        to,
        style,
        line: line(node),
        end: sf.getLineAndCharacterOfPosition(continuation?.end ?? node.end).line + 1,
        ...(continuation ? { viaThen: true } : {}),
        spec: mod.text,
        owner: context(node),
        member,
      };
      imports.push(e);
      parts.forEach(([, local], i) => {
        if (!local) {
          return;
        }
        const sym = checker.getSymbolAtLocation(local);
        if (sym) {
          symbols.set(sym, member[i]);
        }
      });
    }
    function visit(n) {
      if (ts.isIdentifier(n)) {
        refs.push(n);
      }
      if (
        n.name &&
        (ts.isDeclarationStatement(n) ||
          ts.isMethodDeclaration(n) ||
          ts.isVariableDeclaration(n) ||
          ts.isPropertyDeclaration(n) ||
          ts.isPropertySignature(n) ||
          ts.isMethodSignature(n) ||
          ts.isGetAccessor(n)) &&
        ts.isIdentifier(n.name)
      ) {
        const decl = ts.isVariableDeclaration(n) ? n.parent.parent : n;
        defs.push({
          name: n.name.text,
          line: line(n),
          kind: ts.SyntaxKind[n.kind],
          exported: !!decl.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword),
        });
      }
      if (ts.isImportDeclaration(n)) {
        const c = n.importClause,
          b = c?.namedBindings,
          parts = [];
        if (c?.name) {
          parts.push(['default', c.name, c.isTypeOnly]);
        }
        if (b && ts.isNamespaceImport(b)) {
          parts.push(['*', b.name, c.isTypeOnly]);
        } else {
          for (const x of b?.elements || []) {
            parts.push([(x.propertyName || x.name).text, x.name, c.isTypeOnly || x.isTypeOnly]);
          }
        }
        add(
          n,
          n.moduleSpecifier,
          !parts.length
            ? '副作用'
            : parts.every((v) => v[2])
              ? '类型'
              : parts.some((v) => v[2])
                ? '混合'
                : '静态',
          parts,
        );
      } else if (ts.isExportDeclaration(n) && n.moduleSpecifier) {
        const m = n.exportClause;
        add(
          n,
          n.moduleSpecifier,
          n.isTypeOnly ? '类型再导出' : '再导出',
          m && ts.isNamedExports(m)
            ? m.elements.map((x) => [(x.propertyName || x.name).text, null, x.isTypeOnly || n.isTypeOnly])
            : [['*', null, n.isTypeOnly]],
        );
      } else if (ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument)) {
        add(n, n.argument.literal, '类型查询', [[n.qualifier?.getText() || '*', null, true]]);
      } else if (ts.isImportEqualsDeclaration(n) && ts.isExternalModuleReference(n.moduleReference)) {
        add(n, n.moduleReference.expression, 'require', [['*', n.name, n.isTypeOnly]]);
      } else if (ts.isCallExpression(n)) {
        const exp = n.expression;
        if (exp.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(exp) && exp.text === 'require')) {
          let holder = n;
          while (ts.isAwaitExpression(holder.parent) || ts.isParenthesizedExpression(holder.parent)) {
            holder = holder.parent;
          }
          let part = '*';
          if (ts.isPropertyAccessExpression(holder.parent)) {
            holder = holder.parent;
            part = holder.name.text;
          }
          const variable = holder.parent;
          // import(...).then(({ run }) => run()) 的 then 是 Promise 方法，模块成员来自回调绑定。
          const callback =
            part === 'then' && ts.isCallExpression(variable) ? variable.arguments[0] : undefined;
          const continuation =
            callback && (ts.isArrowFunction(callback) || ts.isFunctionExpression(callback))
              ? callback.parameters[0]
              : undefined;
          const b = continuation?.name ?? (ts.isVariableDeclaration(variable) ? variable.name : null);
          if (continuation) {
            part = '*';
          }
          add(
            n,
            n.arguments[0],
            exp.kind === ts.SyntaxKind.ImportKeyword ? '动态' : 'require',
            b && ts.isObjectBindingPattern(b)
              ? b.elements.map((x) => [(x.propertyName || x.name).getText(), x.name, false])
              : [[part, b, false]],
            continuation,
          );
        }
        if (
          f.startsWith('test/') &&
          ts.isPropertyAccessExpression(exp) &&
          /^(?:await )?expect(?:\.soft)?\(/.test(exp.getText()) &&
          /^(?:to|not)/.test(exp.name.text)
        ) {
          (asserts[f] ??= []).push({
            line: line(n),
            end: sf.getLineAndCharacterOfPosition(n.end).line + 1,
            owner: context(n),
            matcher: exp.name.text,
          });
        }
      }
      ts.forEachChild(n, visit);
    }
    visit(sf);
    for (const n of refs) {
      const sym =
        ts.isExportSpecifier(n.parent) && n === (n.parent.propertyName ?? n.parent.name)
          ? checker.getExportSpecifierLocalTargetSymbol(n.parent)
          : ts.isShorthandPropertyAssignment(n.parent)
            ? checker.getShorthandAssignmentValueSymbol(n.parent)
            : checker.getSymbolAtLocation(n);
      const m = symbols.get(sym);
      if (m && !sym.declarations?.some((d) => d.name === n)) {
        m.uses.push({ line: line(n), owner: context(n), role: usage(n, m.type) });
      }
    }
    const counts = new Map();
    for (const e of imports) {
      // 已发表的 I 编号仍以原加载表达式为身份。描述和使用位置独立取自回调参数。
      const keyMembers = e.viaThen ? 'then' : e.member.map((m) => m.name).join(',');
      const id = [f, e.to, e.spec, e.style, keyMembers].join('|');
      counts.set(id, (counts.get(id) || 0) + 1);
      e.id = 'I-' + sha(id + '|' + counts.get(id)).slice(0, 12);
      edges.push(e);
    }
  }
  const result = { files, edges, asserts, other };
  write(cache, JSON.stringify(result));
  return result;
}
