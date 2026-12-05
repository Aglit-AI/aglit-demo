import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { setTimeout } from 'node:timers/promises';

const publicRepo = 'git@github.com:Aglit-AI/aglit-demo.git';
const publicSite = 'https://aglit-ai.github.io/aglit-demo/';
const pagesRef = 'refs/heads/gh-pages';
const assetNames = ['index.html', 'styles.css', 'game.js', 'dev-preview.js', 'art.js', 'levels.js', 'records.js', 'lucas.png', 'lucas-sprites.png'];
const retiredAsset = 'crops.js';
const [command, ...extra] = process.argv.slice(2);

function git(args, options = {}) {
  return execFileSync('git', args, { timeout: 60_000, ...options });
}

function gitText(args, options) {
  return git(args, options).toString('utf8').trim();
}

function syntaxCheck(assets) {
  for (const [name, contents] of assets) {
    if (!name.endsWith('.js')) continue;
    execFileSync(process.execPath, ['--check', '--input-type=module'], { input: contents, stdio: ['pipe', 'inherit', 'inherit'] });
  }
}

function committedAssets(commit) {
  return new Map(assetNames.map((name) => {
    const path = `site/${name}`;
    const entry = gitText(['ls-tree', commit, '--', path]);
    if (!entry.startsWith('100644 blob ')) throw Error(`Expected a regular committed asset at ${path}.`);
    return [name, git(['show', `${commit}:${path}`])];
  }));
}

function manifest(channel, commit, hot) {
  return JSON.stringify({ channel, commit, assets: assetNames, hot }) + '\n';
}

function devFingerprints(assets) {
  const core = createHash('sha256');
  let css;
  let art;
  for (const [name, contents] of assets) {
    const digest = createHash('sha256').update(contents).digest('hex');
    if (name === 'styles.css') css = digest;
    else if (name === 'art.js') art = digest;
    else core.update(name + ':' + digest + '\n');
  }
  return [core.digest('hex'), css, art];
}

function channelDirectory(channel) {
  return channel === 'dev' || channel === 'staging' ? channel + '/' : '';
}

function outputFiles(channel, commit, assets) {
  const files = new Map(assets);
  const hot = channel === 'dev' ? devFingerprints(assets) : undefined;
  if (channel !== 'build') {
    const version = `assets/${commit}/`;
    let html = assets.get('index.html').toString('utf8');
    if (hot) {
      const marker = '<meta name="dev-commit" content="">';
      const fingerprintsMarker = '<meta name="dev-fingerprints" content="">';
      if (!html.includes(marker) || !html.includes(fingerprintsMarker)) throw Error('Missing Dev build markers in index.html.');
      html = html.replace(marker, `<meta name="dev-commit" content="${commit}">`)
        .replace(fingerprintsMarker, `<meta name="dev-fingerprints" content="${hot.join(' ')}">`);
    }
    files.clear();
    for (const [name, contents] of assets) files.set(version + name, contents);
    files.set('index.html', html.replace(/\.\/(styles\.css|game\.js|lucas\.png)"/g,
      (_match, name) => `./${version}${name}"`));
  }
  files.set('release.json', manifest(channel, commit, hot));
  return files;
}

async function publishedPageMatches(channel, commit) {
  const pageUrl = new URL(channelDirectory(channel), publicSite);
  pageUrl.searchParams.set('build', commit);
  const response = await fetch(pageUrl, { signal: AbortSignal.timeout(5_000) });
  if (!response.ok) return false;
  const html = await response.text();
  const modulePath = `./assets/${commit}/game.js`;
  if (!html.includes(`src="${modulePath}"`)) return false;
  if (channel === 'dev' && !html.includes(`<meta name="dev-commit" content="${commit}">`)) return false;
  const module = await fetch(new URL(modulePath, pageUrl), { signal: AbortSignal.timeout(5_000) });
  return module.ok;
}

async function waitForSite(channel, commit) {
  const directory = channelDirectory(channel);
  const url = new URL(`${directory}release.json?v=${commit}`, publicSite);
  for (let attempt = 0; attempt < 24; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(5_000) });
      if (response.ok) {
        const release = await response.json();
        if (release.channel === channel && release.commit === commit &&
            await publishedPageMatches(channel, commit)) {
          console.log(`Live ${channel} verified for ${commit}: ${new URL(directory, publicSite)}`);
          return;
        }
      }
    } catch {
      // Pages can return transient errors while the branch deploys.
    }
    if (attempt < 23) await setTimeout(5_000);
  }
  throw Error(`GitHub Pages did not serve ${channel} for ${commit}. Check the Pages deployment before retrying.`);
}

function releaseBranchTip() {
  const listing = gitText(['ls-remote', publicRepo, pagesRef]);
  if (!listing) return null;
  const [tip] = listing.split(/\s+/);
  git(['fetch', '--quiet', '--no-tags', publicRepo, tip]);
  return tip;
}

function verifyStagingTree(tip, commit, assets) {
  if (!tip || gitText(['show', `${tip}:staging/release.json`]) !== manifest('staging', commit).trim()) {
    throw Error('Production requires this exact revision to be deployed to staging.');
  }
  for (const [name, contents] of outputFiles('staging', commit, assets)) {
    if (!git(['show', `${tip}:staging/${name}`]).equals(Buffer.from(contents))) {
      throw Error(`Staging asset differs from the approved revision: ${name}`);
    }
  }
}

function addToIndex(index, path, contents) {
  const blob = gitText(['hash-object', '-w', '--stdin'], { input: contents });
  git(['update-index', '--add', '--cacheinfo', `100644,${blob},${path}`], index);
}

async function publish(channel, commit, assets) {
  const tip = releaseBranchTip();
  const prefix = channelDirectory(channel);
  if (channel === 'production') {
    verifyStagingTree(tip, commit, assets);
    await waitForSite('staging', commit);
  }

  const temp = mkdtempSync(join(tmpdir(), 'aglit-demo-pages-'));
  try {
    const index = { env: { ...process.env, GIT_INDEX_FILE: join(temp, 'index') } };
    if (tip) git(['read-tree', tip], index);
    git(['update-index', '--force-remove', '--', prefix + retiredAsset], index);
    for (const [name, contents] of outputFiles(channel, commit, assets)) {
      addToIndex(index, prefix + name, contents);
    }
    addToIndex(index, '.nojekyll', '');
    const tree = gitText(['write-tree'], index);
    if (!tip || tree !== gitText(['rev-parse', `${tip}^{tree}`])) {
      const parent = tip ? ['-p', tip] : [];
      const release = gitText([
        '-c', 'user.name=Cloverpost Release',
        '-c', 'user.email=cloverpost-release@users.noreply.github.com',
        'commit-tree', tree, ...parent,
        '-m', `Publish ${channel} ${commit.slice(0, 12)}`,
        '-m', `Guide: cloverpost-release | Publish ${channel}\n\nServe the static game from source ${commit}.\n\n* ${prefix}release.json\n  Records the release channel and exact source revision.`,
      ]);
      // A racing branch update rejects this non-forced push.
      git(['push', publicRepo, `${release}:${pagesRef}`], { stdio: 'inherit' });
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  await waitForSite(channel, commit);
}

try {
  if (extra.length || !['check', 'build', 'dev-build', 'dev', 'staging', 'production', 'live'].includes(command)) {
    throw Error('Usage: node scripts/release.mjs check|build|dev-build|dev|staging|production|live');
  }
  if (command === 'live') {
    const { serveLivePreview } = await import('./live-preview.mjs');
    await serveLivePreview(assetNames, outputFiles);
  } else if (command === 'check') {
    syntaxCheck(new Map(assetNames.map((name) => [name, readFileSync(`site/${name}`)])));
    console.log('Browser modules passed syntax checks.');
  } else {
    const commit = gitText(['rev-parse', '--verify', 'HEAD']);
    const assets = committedAssets(commit);
    syntaxCheck(assets);
    if (command === 'build' || command === 'dev-build') {
      const channel = command === 'dev-build' ? 'dev' : 'build';
      const directory = channel === 'dev' ? join('dist', 'dev') : 'dist';
      rmSync(join(directory, retiredAsset), { force: true });
      for (const [name, contents] of outputFiles(channel, commit, assets)) {
        const path = join(directory, name);
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, contents);
      }
      console.log(`Built ${commit} into ${directory}/.`);
    } else {
      await publish(command, commit, assets);
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
