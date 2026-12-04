---
type: guide
title: Follow changes in the Dev preview
description: Build the integration branch on an Aglit device and keep an open browser on the latest published revision.
tags: [dev, review, pipelines, pages]
---

Open the [Dev preview](https://aglit-ai.github.io/aglit-demo/dev/) before pushing a small change to `dev-swarm`. The branch’s Aglit pipeline builds the committed files, publishes only the Dev directory, and verifies the commit served there. The visible browser checks for a new Dev release every 15 seconds and reloads after GitHub Pages serves it. The footer shows the rendered commit. Browser saves are scoped to the Dev URL.

GitHub Pages serves static files. The loop follows committed, pushed changes and includes the time Pages needs to publish them. A reload resumes from the game’s saved progress.

## Connect the branch

In the Production Demo Team, register the repository's `dev-swarm` branch on its authorized pipeline controller:

```sh
aglit pipelines init --repo git@github.com:Aglit-AI/aglit-demo.git --branch dev-swarm
```

Use the existing team runner with open-source repository write access through its approved credential store. Keep the Dev recipe on `dev-swarm`. Use the release branch for staging and production.

## Check locally

For quick checks while editing, serve `site/` as shown in the [README](../../README.md). Reload the browser after an edit.

To inspect the same Dev package the pipeline publishes, commit your changes and run:

```sh
node scripts/release.mjs dev-build
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Open [the local Dev package](http://127.0.0.1:4173/dev/). Build a new commit and watch the footer change. The release to the public staging URL and approved production promotion are covered in [Releases](releases.md).
