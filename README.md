# Cloverpost

Cloverpost is an original browser farming game for a hands-on Aglit demo. Tend a riverside plot, harvest three crops, and fill the ferry's order. The game uses plain HTML, CSS, JavaScript, and original pixel art. It saves progress in the browser and needs no account.

## Play locally

From the repository root, serve the `site/` folder with any static file server. For example, with Python 3:

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory site
```

Open [localhost:4173](http://127.0.0.1:4173). Select **Plant**, **Water**, or **Harvest**, then choose a bed. A watered crop grows when you select **Next day**. Use **Send to ferry** to sell the harvested crops and buy more seeds.

## Run the Aglit demo

Read [AGENTS.md](AGENTS.md) before making a change. Follow the [demo walkthrough](.aglit/wiki/index.md) for the shared project, Review, Wiki, Pipelines, and device control. The [device walkthrough](.aglit/wiki/devices.md) has a repeatable mobile playthrough.

When GitHub Pages is enabled, the demo has two public channels:

- [Staging](https://aglit-ai.github.io/aglit-demo/staging/) shows the candidate for review.
- [Production](https://aglit-ai.github.io/aglit-demo/) shows the approved release.

Register the [release branch](https://github.com/Aglit-AI/aglit-demo/tree/codex/production-release) on an authorized device in the Production Demo Team. The two GitHub Pages URLs are release channels for the game.
