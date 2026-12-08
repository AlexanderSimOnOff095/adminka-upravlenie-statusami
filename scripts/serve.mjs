import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Serve the checked-in prototype and the Java demo under the same local origin.
const pagePath = fileURLToPath(new URL('../prototype.html', import.meta.url));
const server = http.createServer(async (req, res) => {
  if (req.url.startsWith('/api/')) {
    const upstream = http.request({
      hostname: '127.0.0.1', port: 8080, path: req.url, method: req.method,
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      timeout: 10000,
    }, response => {
      res.writeHead(response.statusCode, {
        'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store',
      });
      response.pipe(res);
    });
    upstream.on('timeout', () => upstream.destroy(new Error('Timeout')));
    upstream.on('error', () => {
      if (res.headersSent) { res.destroy(); return; }
      res.writeHead(502, { 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ code: 'UNAVAILABLE', message: 'Локальный Java-сервис недоступен.' }));
    });
    req.pipe(upstream);
    return;
  }
  if (req.method !== 'GET' || !['/', '/prototype.html'].includes(req.url.split('?')[0])) {
    res.writeHead(404).end();
    return;
  }
  try {
    const page = await readFile(pagePath);
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(page);
  } catch {
    res.writeHead(500).end('Build prototype.html before starting the server.');
  }
});
server.listen(4173, '127.0.0.1', () => console.log('Макет: http://127.0.0.1:4173/   Java REST: http://127.0.0.1:4173/?mode=api'));
