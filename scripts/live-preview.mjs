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

  function sendRelease(response) {
    response.writeHead(200, { 'Content-Type': types.get('json') });
    response.end(current.files.get('release.json'));
  }

  function update() {
    if (!lstatSync(directory).isDirectory()) throw Error('Expected the local site directory.');
    const assets = new Map(assetNames.map((name) => [name, readAsset(name)]));
    const hash = createHash('sha256');
    for (const data of assets.values()) hash.update(createHash('sha256').update(data).digest());
    const revision = hash.digest('hex').slice(0, 40);
    if (current?.revision === revision) return;
    const files = outputFiles('dev', revision, assets);
    const base = './assets/' + revision + '/';
    const modules = ['art.js', 'dev-preview.js', 'levels.js', 'records.js'];
    const head = [
      '<meta name="live-preview" content="enabled">',
      ...modules.map((name) => '<link rel="modulepreload" href="' + base + name + '">'),
      '<link rel="preload" as="image" href="' + base + 'lucas-sprites.png">',
    ];
    files.set('index.html', files.get('index.html').replace('</head>', '  ' + head.join('\n  ') + '\n</head>'));
    current = { revision, files };
    recent.delete(revision);
    recent.set(revision, files);
    if (recent.size > 8) recent.delete(recent.keys().next().value);
    for (const client of clients) {
      clients.delete(client);
      sendRelease(client);
    }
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

  const server = createServer((request, response) => {
    const [pathname, query] = request.url.split('?', 2);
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
    if (pathname === '/dev/updates' && method === 'GET') {
      const after = new URLSearchParams(query).get('after');
      if (after !== current.revision) {
        sendRelease(response);
        return;
      }
      if (clients.size >= 64) {
        response.writeHead(503).end();
        return;
      }
      clients.add(response);
      const timeout = setTimeout(() => {
        clients.delete(response);
        response.writeHead(204).end();
      }, 20_000);
      response.once('close', () => {
        clients.delete(response);
        clearTimeout(timeout);
      });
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
    if (revision) response.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    response.writeHead(200, {
      'Content-Type': types.get(name.split('.').at(-1)),
      'Content-Length': Buffer.byteLength(contents),
    });
    response.end(method === 'HEAD' ? undefined : contents);
  });

  server.once('close', () => {
    watcher.close();
    clearTimeout(pending);
  });
  const port = 4199;
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  }).catch((error) => {
    watcher.close();
    throw error;
  });
  console.log('Live preview listening on http://127.0.0.1:' + port + '/dev/');
}
