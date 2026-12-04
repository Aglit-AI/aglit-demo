import { createHash } from 'node:crypto';
import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync, watch } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const directory = fileURLToPath(new URL('../site', import.meta.url));
const types = new Map([
  ['html', 'text/html; charset=utf-8'],
  ['css', 'text/css; charset=utf-8'],
  ['js', 'text/javascript; charset=utf-8'],
  ['json', 'application/json; charset=utf-8'],
  ['png', 'image/png'],
]);

function readAsset(name) {
  const file = openSync(join(directory, name), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const info = fstatSync(file);
    if (!info.isFile() || info.nlink !== 1 || info.size > 1024 * 1024) {
      throw Error('Invalid live preview asset.');
    }
    return readFileSync(file);
  } finally {
    closeSync(file);
  }
}

export async function serveLivePreview(assetNames, outputFiles) {
  const clients = new Set();
  const recent = new Map();
  let current;
  let pending;

  function sendRevision(client) {
    if (client.writableLength > 4096) client.end();
    else client.write('data: ' + current.revision + '\n\n');
  }

  function update() {
    if (!lstatSync(directory).isDirectory()) throw Error('Expected the local site directory.');
    const assets = new Map(assetNames.map((name) => [name, readAsset(name)]));
    const hash = createHash('sha256');
    for (const data of assets.values()) hash.update(createHash('sha256').update(data).digest());
    const revision = hash.digest('hex').slice(0, 40);
    if (current?.revision === revision) return;
    const files = outputFiles('dev', revision, assets);
    files.set('index.html', files.get('index.html').replace('</head>', '  <meta name="live-preview" content="enabled">\n</head>'));
    current = { revision, files };
    recent.delete(revision);
    recent.set(revision, files);
    if (recent.size > 8) recent.delete(recent.keys().next().value);
    for (const client of clients) sendRevision(client);
  }

  update();
  const watcher = watch(directory, (_event, name) => {
    if (name && !assetNames.includes(name)) return;
    clearTimeout(pending);
    pending = setTimeout(() => {
      try {
        update();
      } catch {
        // An editor can leave an incomplete file briefly during a save.
        console.warn('Live preview is holding the previous snapshot until the next valid save.');
      }
    }, 45);
  });

  const heartbeat = setInterval(() => {
    for (const client of clients) sendRevision(client);
  }, 10_000);

  const server = createServer((request, response) => {
    const [pathname] = request.url.split('?', 1);
    const { method } = request;
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
    if (method !== 'GET' && method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    if (pathname === '/' || pathname === '/dev') {
      response.writeHead(302, { Location: '/dev/' }).end();
      return;
    }
    if (pathname === '/dev/events' && method === 'GET') {
      if (clients.size >= 64) {
        response.writeHead(503).end();
        return;
      }
      response.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'X-Accel-Buffering': 'no',
      });
      clients.add(response);
      response.on('close', () => clients.delete(response));
      response.write('retry: 1000\n');
      sendRevision(response);
      return;
    }

    const [, revision] = /^\/dev\/assets\/([a-f0-9]{40})\//.exec(pathname) ?? [];
    const name = pathname === '/dev/' ? 'index.html' : pathname.slice('/dev/'.length);
    const files = revision ? recent.get(revision) : current.files;
    const contents = pathname.startsWith('/dev/') ? files?.get(name) : undefined;
    if (contents === undefined) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'Content-Type': types.get(name.split('.').at(-1)) });
    response.end(method === 'HEAD' ? undefined : contents);
  });

  server.once('close', () => {
    watcher.close();
    clearTimeout(pending);
    clearInterval(heartbeat);
  });
  const port = 4199;
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  }).catch((error) => {
    watcher.close();
    clearInterval(heartbeat);
    throw error;
  });
  console.log('Live preview listening on http://127.0.0.1:' + port + '/dev/');
}
