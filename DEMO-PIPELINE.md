# Cloverpost on the demo team

Register branch `codex/demo-team-pipeline` on the demo team's Aglit device. The pipeline on this branch builds the static game, then checks that every game asset on each GitHub Pages URL matches the immutable commit in that URL's release manifest.

The release controller tracks `main`. Its staging stage publishes the game, and its production stage publishes the approved candidate. The demo validation pipeline reads both public deployments and can run with a public HTTPS Git checkout.

Code review stays on `dev-swarm` against `main`. See the [main branch agent guide](https://github.com/Aglit-AI/aglit-demo/blob/main/AGENTS.md) and [project wiki](https://github.com/Aglit-AI/aglit-demo/tree/main/.aglit/wiki).
