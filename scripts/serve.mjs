#!/usr/bin/env node
// Serves the built site (`_site/` by default) for local checks. No dependencies.
// Sends `Access-Control-Allow-Origin: *` like GitHub Pages does: the sandboxed player frames
// have an opaque origin and load the v5 modules with CORS.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';

const { values: args } = parseArgs({
  options: {
    port: { type: 'string', default: '8765' },
    root: { type: 'string', default: '_site' },
  },
});

const root = resolve(args.root);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.vtt': 'text/vtt; charset=utf-8',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8',
  '.ts': 'text/plain; charset=utf-8',
};

function resolvePath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0]);
  const file = normalize(join(root, decoded));
  if (file !== root && !file.startsWith(root + sep)) return null;
  if (existsSync(file) && statSync(file).isDirectory()) return join(file, 'index.html');
  return file;
}

createServer((request, response) => {
  const headers = { 'access-control-allow-origin': '*', 'cache-control': 'no-store' };
  const file = resolvePath(new URL(request.url, 'http://localhost').pathname);
  if (!file || !existsSync(file) || !statSync(file).isFile()) {
    response.writeHead(file ? 404 : 403, { ...headers, 'content-type': 'text/plain; charset=utf-8' });
    response.end(file ? 'Not found' : 'Forbidden');
    return;
  }
  response.writeHead(200, { ...headers, 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(response);
}).listen(Number(args.port), () => {
  console.log(`serve: http://localhost:${args.port}/ (${root})`);
});
