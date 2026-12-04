# Cloverpost agent guide

Cloverpost is a static browser farming game and a public Aglit walkthrough. Make changes that a reviewer can see in the game and verify on a small screen.

## Where to work

- `site/index.html` and `site/styles.css` own the interface. `site/game.js` owns gameplay, browser saves, and controls.
- `site/crops.js` holds crop names, starting stock, values, and growth times. `site/art.js` draws the original pixel art.
- `.aglit/repo.yaml` sets `main` as the review base and `dev-swarm` as the integration branch. `.aglit/wiki/` supplies the Aglit Wiki tab.
- The [release branch](https://github.com/Aglit-AI/aglit-demo/tree/codex/production-release) defines the build, preview, and approval-gated production stages. Register that branch on an authorized device in the Production Demo Team. `scripts/release.mjs` packages and publishes the static game.

In Aglit, open the registered project from the project picker. Edit that shared folder and run Git from its source computer. See the [project setup](.aglit/wiki/setup.md) for registration and sync.

## Verify and review

1. Serve `site/` as shown in the [README](README.md). Run `node scripts/release.mjs check` for a targeted syntax check.
2. Plant, water, advance the day, harvest, send the crate, and reload to check the save. Use the [device walkthrough](.aglit/wiki/devices.md) to repeat it with touch and at phone width.
3. Commit only your changes on `dev-swarm`. Include a review guide like this, then open or update the pull request to `main`.

   ```text
   Adjust the starting radish supply

   Guide: starter-radishes | Starting seed supply

   Give a new farm enough seeds to fill an additional bed on day one.

   * site/crops.js
     Set the initial radish stock and verify it in a fresh browser session.
   ```

4. Review the diff and attach fresh proof to the Aglit task. After merge, use the candidate's staging URL and the run receipt to confirm its commit. Ask an authorized human to approve the exact candidate for production.

## Keep the public project safe

Everything in Git history, pull requests, and the two release channels is public. Keep internal URLs, names of private teams or devices, identifiers, logs, auth material, and account screenshots in authorized private systems. Use the project's managed credentials store or the runner's approved credential mechanism. Publish proof only after reviewing every frame for sensitive content.

Keep pipeline execution on the authorized Aglit device and use branch-based GitHub Pages for static serving when enabled by the owner. Keep the production approval gate. The release script publishes only the five game files and generated release metadata. See [Releases](.aglit/wiki/releases.md).
