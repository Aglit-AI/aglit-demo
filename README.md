# Lantern Line

Lantern Line is an original side-scrolling platformer featuring Aglit’s Lucas avatar. Cross two moonlit routes, collect three sparks on each route, and relight the beacons. Play **Endless Run** for a new crossing after every beacon. A fall ends that run, and your personal best stays on this browser after restarting. The game runs in the browser with keyboard and touch controls and saves progress to that browser.

## Play locally

From the repository root, serve `site/` with a static file server:

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory site
```

Open [localhost:4173](http://127.0.0.1:4173). Move with the arrow keys or A and D. Jump with Space. On touchscreens, hold a direction and tap **Jump**. Light the checkpoint to keep your place if you fall or reload.

## Run the Aglit demo

Read [AGENTS.md](AGENTS.md) before editing. The [demo walkthrough](.aglit/wiki/index.md) covers project sync, Review, Wiki, Pipelines, and device control. Use the [device walkthrough](.aglit/wiki/devices.md) to play the same candidate on desktop, iPhone, and Android.

- [Dev](https://aglit-ai.github.io/aglit-demo/dev/) follows the `dev-swarm` integration branch after its Aglit pipeline publishes.
- [Staging](https://aglit-ai.github.io/aglit-demo/staging/) shows the candidate for review.
- [Production](https://aglit-ai.github.io/aglit-demo/) shows the approved release.

Register the [release branch](https://github.com/Aglit-AI/aglit-demo/tree/codex/production-release) on an authorized device in the Production Demo Team. Each Pages URL has its own browser save. The [Dev preview guide](.aglit/wiki/dev-preview.md) covers branch updates and local preview.
