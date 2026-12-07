# Aglit World agent guide

Aglit World is an original browser platformer and a public Aglit walkthrough. Aim for changes reviewers can see in the game and verify on a small screen.

## Where to work

- `site/index.html` and `site/styles.css` define the interface. `site/game.js` handles movement, collisions, browser saves, and input.
- `site/levels.js` defines the routes, platforms, sparks, and beacons. `site/art.js` draws the scenery and animates the full-body Lucas sprites in `site/lucas-sprites.png`. The sheet packs one idle frame, eight walk frames, and three jump frames from Aglit’s Lucas pixel art into 64 px cells.
- `site/records.js` persists the Endless Run personal best.
- `ios/` and `android/` package the same game as offline simulator apps. The [README](README.md) gives local build and install steps.
- `.aglit/repo.yaml` sets `main` as the review base and `dev-swarm` as the integration branch. `.aglit/wiki/` supplies the Aglit Wiki tab.
- The [release branch](https://github.com/Aglit-AI/aglit-demo/tree/codex/production-release) defines build, staging, and approval-gated production. Run it from an authorized device in the Production Demo Team. The separate Dev pipeline on `dev-swarm` publishes only the public Dev URL. `scripts/release.mjs` packages and publishes the static game.

Open the registered project from the Aglit project picker. Edit the shared folder and run Git on the source computer. See [project setup](.aglit/wiki/setup.md).

## Verify and review

1. Start the live dev server as shown in the [README](README.md). Run `node scripts/release.mjs check` for a targeted syntax check.
2. Open the game and start a run. Collect sparks, cross a gap, and fall to check the run summary. Select **Play again** and verify the personal best survives a reload. Use the [device walkthrough](.aglit/wiki/devices.md) to check touch and small screens.
3. Commit only your changes on `dev-swarm`. Include a review guide like the one below, then open or update the pull request to `main`.

   ```text
   Move the first Ravine spark closer to its landing

   Guide: ravine-first-spark | First spark placement

   Make the first collectible easier to reach on a short jump.

   * site/levels.js
     Move the first spark and verify it with keyboard and touch controls.
   ```

4. Confirm the [Dev preview](.aglit/wiki/dev-preview.md) reports your branch commit, then review the diff and attach fresh proof to the Aglit task. After merge, check the staging URL and run receipt against the candidate commit. Ask an authorized human to approve that exact commit for production.

## Keep the public project safe

Git history, pull requests, and both release channels are public. Keep internal URLs, private team and device names, identifiers, logs, auth material, and account screenshots in approved private systems. Use the project's managed credentials store or the runner's approved credential mechanism. Inspect each frame of public proof before sharing it.

Run Pipelines on the authorized Aglit device and use branch-based GitHub Pages for static serving. Preserve the production approval gate. The release script publishes an allowlist of committed game assets and generates a manifest with the channel and source revision. See [Releases](.aglit/wiki/releases.md).
