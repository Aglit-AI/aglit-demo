---
type: guide
title: Stage and promote the game
description: Use one device-owned Aglit pipeline to build, stage, and approve a public game release.
tags: [pipelines, staging, production, approvals]
---

## One-time setup

Use an authorized Aglit pipeline controller with Git, Node.js 22 or newer, verified GitHub access, and permission to push the demo's `gh-pages` branch. Keep credentials in the approved private runner store.

If GitHub Pages is approved for the demo, configure the repository's Pages source to **Deploy from a branch**, `gh-pages`, `/(root)`. This may require a first staging branch push before GitHub offers it in the selector. The Aglit pipeline owns packaging and promotion. GitHub Pages uses its built-in deployment for the static branch.

In the Production Demo Team, choose its authorized controller and register the repository URL with branch `codex/production-release`. The current CLI also supports:

```sh
aglit pipelines init --repo https://github.com/Aglit-AI/aglit-demo.git --branch codex/production-release
```

## Release a candidate

1. Merge the reviewed change into `main`, then merge that revision into `codex/production-release`. The device checks browser module syntax and assembles the committed game files.
2. Follow **Publish staging**. It writes the candidate under `/staging/` on the Pages branch and verifies the live manifest, page, and revision-specific game module. Play [staging](https://aglit-ai.github.io/aglit-demo/staging/) and save proof on the task.
3. An authorized human promotes the exact staged candidate from the Aglit Pipelines view. Production checks that staging still serves that revision and that the staged game files match it byte for byte. Published pages use revision-specific asset URLs so a returning browser loads the correct game files.
4. Confirm the [production game](https://aglit-ai.github.io/aglit-demo/) shows the approved commit in its footer and the pipeline has a successful receipt.

If a more recent candidate is already staged, review that newer candidate or intentionally redeploy the chosen candidate to staging before requesting production approval. If a Pages deployment takes longer than the pipeline's check window, inspect the published `release.json` and Pages deployment before retrying.
