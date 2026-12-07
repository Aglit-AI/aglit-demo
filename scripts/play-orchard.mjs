import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../Unity/', import.meta.url));
const version = readFileSync(join(project, 'ProjectSettings/ProjectVersion.txt'), 'utf8').match(/^m_EditorVersion: (\S+)/m)[1];
const defaults = {
  darwin: `/Applications/Unity/Hub/Editor/${version}/Unity.app/Contents/MacOS/Unity`,
  win32: join(process.env.ProgramFiles || 'C:\\Program Files', 'Unity', 'Hub', 'Editor', version, 'Editor', 'Unity.exe'),
  linux: join(homedir(), 'Unity', 'Hub', 'Editor', version, 'Editor', 'Unity'),
};
const editor = process.env.UNITY_EDITOR || defaults[process.platform];
if (process.argv.includes('--unity') && (!editor || !existsSync(editor))) {
  console.error(`Install Unity ${version} or set UNITY_EDITOR to run the optional Unity scene.`);
  process.exitCode = 1;
} else if (!process.argv.includes('--unity')) {
  console.log('Starting Canal Orchard in your browser.');
  const { createServer } = await import('vite');
  const root = fileURLToPath(new URL('../review-preview/', import.meta.url));
  const server = await createServer({ configFile: false, root, publicDir: false, server: { host: '127.0.0.1', fs: { allow: [root] } } });
  await server.listen();
  server.printUrls();
} else {
  const child = spawn(editor, ['-projectPath', project, '-executeMethod', 'Aglit.World.Editor.OrchardLauncher.Play'], { stdio: 'inherit' });
  child.on('error', error => { console.error(error.message); process.exitCode = 1; });
  child.on('exit', code => { process.exitCode = code ?? 1; });
}
