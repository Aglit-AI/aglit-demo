const site = new URL('https://aglit-ai.github.io/aglit-demo/');
const source = new URL('https://raw.githubusercontent.com/Aglit-AI/aglit-demo/');
const sharedAssets = ['index.html', 'styles.css', 'game.js', 'art.js'];
const farmAssets = [...sharedAssets, 'crops.js'];
const platformerAssets = [...sharedAssets, 'levels.js', 'lucas.png', 'lucas-sprites.png'];
const recordAssets = [...platformerAssets, 'records.js'];
const [channel] = process.argv.slice(2);

async function read(url) {
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw Error(`HTTP ${response.status} for ${url.href}`);
  return response;
}

try {
  if (!['staging', 'production'].includes(channel) || process.argv.length !== 3) {
    throw Error('Usage: node scripts/verify-live.mjs staging|production');
  }
  const published = new URL(channel === 'staging' ? 'staging/' : './', site);
  const release = await (await read(new URL('release.json', published))).json();
  if (release.channel !== channel || !/^[a-f0-9]{40}$/.test(release.commit ?? '')) {
    throw Error(`Invalid release manifest at ${published.href}`);
  }
  const names = release.assets === undefined ? farmAssets :
    Array.isArray(release.assets) && release.assets.includes('records.js') ? recordAssets : platformerAssets;
  if (release.assets !== undefined &&
    (!Array.isArray(release.assets) || release.assets.length !== names.length ||
      !names.every((name) => release.assets.includes(name)))) {
    throw Error(`Unexpected release asset list at ${published.href}`);
  }
  await Promise.all(names.map(async (name) => {
    const liveUrl = new URL(name, published);
    liveUrl.searchParams.set('v', release.commit);
    const committedUrl = new URL(`${release.commit}/site/${name}`, source);
    const responses = await Promise.all([read(liveUrl), read(committedUrl)]);
    const [live, committed] = await Promise.all(responses.map(async (r) => Buffer.from(await r.arrayBuffer())));
    if (!live.equals(committed)) throw Error(`Published ${name} differs from source ${release.commit}`);
  }));
  console.log(`Verified ${channel} ${release.commit} at ${published.href}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
