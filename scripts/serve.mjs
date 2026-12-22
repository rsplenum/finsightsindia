// A static server for dist/, for the checks and for looking at the built site. No dependencies.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon' };
export function serve(dir = 'dist', port = 4321) {
  const server = createServer(async (req, res) => {
    try {
      let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
      let file = join(dir, p);
      if ((await stat(file).catch(() => null))?.isDirectory()) file = join(file, 'index.html');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404, { 'content-type': 'text/html' }).end(await readFile(join(dir, '404.html')).catch(() => 'Not found')); }
  });
  return new Promise((ok) => server.listen(port, () => ok(server)));
}
if (import.meta.url === `file://${process.argv[1]}`) { await serve(process.argv[2] ?? 'dist', +(process.argv[3] ?? 4321)); console.log('http://localhost:' + (process.argv[3] ?? 4321)); }
