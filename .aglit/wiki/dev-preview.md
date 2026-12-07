---
type: guide
title: Follow changes in the Dev preview
description: Build the integration branch on an Aglit device and keep an open browser on the latest published revision.
tags: [dev, review, pipelines, pages]
---

Open the [Dev preview](https://aglit-ai.github.io/aglit-demo/dev/) before pushing a small change to `dev-swarm`. The branch’s Aglit pipeline builds the committed files, publishes only the Dev directory, and verifies the commit served there. The visible browser checks every 15 seconds. When Pages serves a new build, stylesheet and artwork module changes apply in place without resetting Lucas or the current route. Changes to gameplay code, levels, HTML or other assets reload the page and resume saved progress. The footer shows the rendered commit. Browser saves are scoped to the Dev URL.

GitHub Pages serves static files. Updates follow pushed commits. Allow time for the Aglit device to pick up the commit, build it and publish it to Pages.

## Connect the branch

In the Production Demo Team, register the repository's `dev-swarm` branch on its authorized pipeline controller:

```sh
aglit pipelines init --repo git@github.com:Aglit-AI/aglit-demo.git --branch dev-swarm
```

Use the existing team runner with open-source repository write access through its approved credential store. Keep the Dev recipe on `dev-swarm`. Use the release branch for staging and production.

## Check locally

Start the server from the shared project folder:

```sh
npm ci
npm run dev:classic
```

Open [Local Dev](http://127.0.0.1:5173/dev/). Keep the tab open while saving a change. The server sends updates over a WebSocket as soon as the source changes. Changes to `site/styles.css` and `site/art.js` update in place and preserve Lucas's position. HTML and gameplay changes reload the page and resume saved progress.

The server listens on the source computer's loopback interface. From another authorized computer, use your existing private SSH route. Replace `SOURCE_HOST` with the source computer's SSH destination and open the same Local Dev URL on the client:

```sh
ssh -N -L 5173:127.0.0.1:5173 SOURCE_HOST
```

## Share live Dev

On the source computer, run `node scripts/release.mjs live`. The live server listens on loopback port 4199. Point an approved HTTPS tunnel at that port, then open the tunnel's `/dev/` URL on each device. Keep the server and tunnel running for the session. Temporary tunnel URLs can rotate.

The public preview serves only the game assets used by the Pages build. The browser holds an update request open so it can receive the latest game revision as soon as an asset is saved, including edits that have yet to be committed. Styles and artwork hot-update in place. HTML and gameplay edits reload and resume saved progress.

## Check the Dev package

To inspect the same Dev package the pipeline publishes, commit your changes and run:

```sh
node scripts/release.mjs dev-build
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Open [the local Dev package](http://127.0.0.1:4173/dev/). Build a new commit with a visible change in styles.css or art.js. Keep the Dev tab open, move Lucas away from the start and watch for the visual change and the new footer revision. Confirm that the same tab keeps Lucas at his current position. A gameplay change should reload and restore saved progress. The release to the public staging URL and approved production promotion are covered in [Releases](releases.md).
