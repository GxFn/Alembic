import ts from 'typescript';
import { load, sha } from './scan.mjs';
// 命令以 action 声明为准，路由以 HttpServer 中真实挂载的 router 为准。
export function entrypoints(imports) {
  const entries = [],
    groups = new Map([['program', '']]);
  const parse = (f) => ts.createSourceFile(f, load('../' + f), ts.ScriptTarget.Latest, true);
  const at = (sf, n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const add = (file, n, kind, path, args, mount = 0, action) => {
    const id = 'A-' + sha(file.fileName + kind + path).slice(0, 12);
    const line = at(file, n);
    // 命令链的首个 token 可能位于上一行。分别记录 command 声明、回调实参和完整语句末尾。
    const body = action || n.arguments.at(-1);
    const handler = at(file, body);
    const handlerEnd = file.getLineAndCharacterOfPosition(body.end).line + 1;
    const end = kind === 'CLI' ? handlerEnd : file.getLineAndCharacterOfPosition(n.end).line + 1;
    const symbol = kind === 'CLI' ? path + '.action' : n.expression.getText() + ' ' + path;
    if (handler < line || handlerEnd < handler || end < handlerEnd) {
      throw Error('入口行段错位 ' + id);
    }
    entries.push({
      id,
      kind,
      path,
      line,
      end,
      handler,
      handlerEnd,
      symbol,
      file: file.fileName,
      args,
      mount,
    });
  };
  const cli = parse('bin/cli.ts');
  for (const stmt of cli.statements) {
    const v = ts.isVariableStatement(stmt) ? stmt.declarationList.declarations[0] : null;
    let call = v?.initializer ?? (ts.isExpressionStatement(stmt) ? stmt.expression : null);
    let name,
      action = null,
      options = [],
      decl;
    while (call && ts.isCallExpression(call) && ts.isPropertyAccessExpression(call.expression)) {
      const key = call.expression.name.text,
        value = call.arguments[0];
      if (key === 'command' && ts.isStringLiteral(value)) {
        name = value.text;
        decl = call.expression.name;
      }
      if (key === 'action') {
        action = value;
      }
      if (key === 'option' && ts.isStringLiteral(value)) {
        options.unshift(value.text);
      }
      if (key === 'argument' && ts.isStringLiteralLike(value)) {
        const [, description, fallback] = call.arguments;
        const descr =
          description && ts.isStringLiteralLike(description)
            ? ' ' + description.text.replace(/^操作[:：]\s*/, '')
            : '';
        const initial = fallback && ts.isStringLiteralLike(fallback) ? '（默认 ' + fallback.text + '）' : '';
        options.unshift(value.text + descr + initial);
      }
      call = call.expression.expression;
    }
    if (!name || !call || !groups.has(call.getText())) {
      continue;
    }
    const path = [groups.get(call.getText()), name].filter(Boolean).join(' ');
    if (v) {
      groups.set(v.name.getText(), path);
    }
    if (action) {
      add(cli, decl, 'CLI', 'alembic ' + path, options, 0, action);
    }
  }
  const root = parse('lib/http/HttpServer.ts');
  const map = new Map(
    imports
      .filter((e) => e.from === root.fileName && e.to.startsWith('lib/http/routes/'))
      .map((e) => [e.member[0].local, e.to]),
  );
  function walk(sf, callback) {
    function visit(n) {
      if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression)) {
        callback(n, n.expression.expression.getText(), n.expression.name.text, n.arguments[0]);
      }
      ts.forEachChild(n, visit);
    }
    visit(sf);
  }
  let prefix = '';
  function find(n) {
    if (
      ts.isVariableDeclaration(n) &&
      n.name.getText() === 'apiPrefix' &&
      n.initializer &&
      ts.isStringLiteral(n.initializer)
    ) {
      prefix = n.initializer.text;
    }
    ts.forEachChild(n, find);
  }
  find(root);
  const verbs = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'];
  walk(root, (call, obj, verb, arg) => {
    if (obj !== 'this.app' || !arg) {
      return;
    }
    const path = ts.isStringLiteralLike(arg)
      ? arg.text
      : ts.isTemplateExpression(arg) && arg.templateSpans[0].expression.getText() === 'apiPrefix'
        ? prefix + arg.templateSpans[0].literal.text
        : null;
    if (!path) {
      return;
    }
    if (verbs.includes(verb) && !path.includes('*')) {
      add(root, call, verb.toUpperCase(), path, []);
    }
    const file = map.get(call.arguments[1]?.getText());
    if (verb !== 'use' || !file) {
      return;
    }
    const sf = parse(file);
    walk(sf, (n, obj, method, part) => {
      if (obj !== 'router' || !verbs.includes(method) || !part || !ts.isStringLiteralLike(part)) {
        return;
      }
      const args = n.arguments
        .slice(1)
        .filter(ts.isCallExpression)
        .map((x) => x.getText().slice(0, 110));
      add(sf, n, method.toUpperCase(), path + (part.text === '/' ? '' : part.text), args, at(root, call));
    });
  });
  if (
    !prefix ||
    entries.filter((e) => e.kind === 'CLI').length < 25 ||
    !entries.some((e) => e.path === '/api/v1/jobs/bootstrap')
  ) {
    throw Error('入口提取失败');
  }
  return entries;
}
