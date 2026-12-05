import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const site = new URL('../site/', import.meta.url);
const output = new URL('../dist/ios-web/', import.meta.url);
const entry = fileURLToPath(new URL('game.js', site));
const bundled = await build({
  root: fileURLToPath(site),
  configFile: false,
  publicDir: false,
  define: { 'import.meta.hot': 'undefined' },
  build: {
    write: false,
    sourcemap: false,
    rolldownOptions: { transform: { define: { 'import.meta.url': 'document.baseURI' } } },
    lib: { entry, name: 'AglitWorld', formats: ['iife'] },
  },
});
const outputs = Array.isArray(bundled) ? bundled : [bundled];
const game = outputs.flatMap((result) => result.output).find((file) => file.type === 'chunk' && file.isEntry);
if (!game) throw Error('The game bundle is missing.');

const html = await readFile(new URL('index.html', site), 'utf8');
const moduleScript = '<script src="./game.js" type="module"></script>';
if (!html.includes(moduleScript)) throw Error('The game entry script is missing from index.html.');

await mkdir(output, { recursive: true });
await Promise.all([
  writeFile(new URL('index.html', output), html.replace(moduleScript, '<script src="./game.js" defer></script>')),
  writeFile(new URL('game.js', output), game.code),
  copyFile(new URL('styles.css', site), new URL('styles.css', output)),
  copyFile(new URL('lucas.png', site), new URL('lucas.png', output)),
]);
