import http from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const types = {
  'index.html': 'text/html',
  'theme.css': 'text/css',
  'app.js': 'text/javascript',
  'elk.js': 'text/javascript',
  'atlas.json': 'application/json',
};
export async function serve(port = 0) {
  const app = http.createServer((req, res) => {
    const name = (req.url || '').split('?')[0].slice(1) || 'index.html';
    if (!Object.hasOwn(types, name)) {
      res.writeHead(404);
      res.end();
      return;
    }
    try {
      const b = readFileSync(new URL('../dist/' + name, import.meta.url));
      res.writeHead(200, {
        'Content-Type': types[name] + ';charset=utf-8',
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(b);
    } catch (err) {
      console.error(err.message);
      res.writeHead(503);
      res.end('请先构建图谱');
    }
  });
  await new Promise((ok, no) => {
    app.on('error', no);
    app.listen(port, '127.0.0.1', ok);
  });
  const url = 'http://127.0.0.1:' + app.address().port + '/';
  return { app, url };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { url } = await serve(Number(process.env.PORT || process.argv[2] || 0));
  console.log('Alembic Architecture Atlas · ' + url + '#/home');
}
