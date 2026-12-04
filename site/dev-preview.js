const revisionPattern = /^[a-f0-9]{40}$/;
const hashPattern = /^[a-f0-9]{64}$/;
const updateInterval = 15_000;

function prepareStylesheet(url) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = url;
  link.media = 'not all';
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(fail, 5_000);
    function fail() {
      clearTimeout(timeout);
      link.remove();
      reject(Error('The Dev stylesheet is unavailable.'));
    }
    link.addEventListener('error', fail, { once: true });
    link.addEventListener('load', () => {
      clearTimeout(timeout);
      resolve(link);
    }, { once: true });
    document.head.append(link);
  });
}

export function followRelease(updateArtwork) {
  const label = document.querySelector('#release');
  let stylesheet = document.querySelector('link[rel="stylesheet"]');
  const meta = document.querySelector('meta[name="dev-commit"]');
  let commit = meta.content;
  const dev = revisionPattern.test(commit);
  const live = document.querySelector('meta[name="live-preview"]');
  const fingerprints = document.querySelector('meta[name="dev-fingerprints"]').content.split(' ');
  const [core] = fingerprints;
  let [, css, art] = fingerprints;
  let checking = false;

  function showRevision(channel, revision) {
    label.textContent = channel + ' · ' + revision.slice(0, 7);
  }

  async function checkRelease(nextRelease) {
    if (checking) return;
    checking = true;
    try {
      let release = nextRelease;
      if (!release) {
        const manifestUrl = new URL('./release.json', location.href);
        if (dev) manifestUrl.searchParams.set('check', String(Date.now()));
        const response = await fetch(manifestUrl, { cache: 'no-store', signal: AbortSignal.timeout(5_000) });
        if (!response.ok) return;
        release = await response.json();
      }
      if (!revisionPattern.test(release.commit)) return;
      if (!dev) {
        if (['build', 'staging', 'production'].includes(release.channel)) showRevision(release.channel, release.commit);
        return;
      }
      if (release.channel !== 'dev' || release.commit === commit) return;

      const hot = Array.isArray(release.hot) && release.hot.length === 3 && release.hot.every((hash) => hashPattern.test(hash));
      if (!hot || release.hot[0] !== core) {
        const page = new URL(location.href);
        if (page.searchParams.get('build') === release.commit) return;
        page.searchParams.set('build', release.commit);
        const nextPage = await fetch(page, { cache: 'no-store', signal: AbortSignal.timeout(5_000) });
        if (nextPage.ok && (await nextPage.text()).includes('<meta name="dev-commit" content="' + release.commit + '">')) {
          location.replace(page);
        }
        return;
      }

      const base = new URL('./assets/' + release.commit + '/', location.href);
      const [, nextCss, nextArt] = release.hot;
      const artUrl = new URL('art.js', base);
      artUrl.searchParams.set('check', String(Date.now()));
      const renderer = art === nextArt ? null : await import(artUrl.href);
      if (renderer && typeof renderer.drawWorld !== 'function') return;
      if (css !== nextCss) {
        const nextStylesheet = await prepareStylesheet(new URL('styles.css', base));
        nextStylesheet.media = 'all';
        stylesheet.remove();
        stylesheet = nextStylesheet;
      }
      if (renderer) updateArtwork(renderer.drawWorld);
      [css, art] = [nextCss, nextArt];
      commit = release.commit;
      meta.content = commit;
      showRevision(live ? 'live dev' : 'dev', commit);
    } catch {
      // Keep playing while the latest snapshot becomes available.
    } finally {
      checking = false;
    }
  }

  async function watchLive() {
    const updates = new URL('./updates', location.href);
    for (;;) {
      updates.searchParams.set('after', commit);
      try {
        const response = await fetch(updates, { cache: 'no-store', signal: AbortSignal.timeout(30_000) });
        if (response.status === 204) continue;
        if (response.ok) {
          const previous = commit;
          await checkRelease(await response.json());
          if (commit !== previous) continue;
        }
      } catch {
        // Retry after a temporary tunnel or network disconnect.
      }
      await new Promise((resolve) => window.setTimeout(resolve, 850));
    }
  }

  if (dev) {
    showRevision(live ? 'live dev' : 'dev', commit);
    if (live) {
      void watchLive();
      return;
    }
    const checkVisible = () => {
      if (document.visibilityState === 'visible') void checkRelease();
    };
    window.setInterval(checkVisible, updateInterval);
    document.addEventListener('visibilitychange', checkVisible);
  }
  void checkRelease();
}
