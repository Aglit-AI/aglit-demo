# Aglit World

Aglit World opens in **Canal Orchard**, a watercolor village built in Blender and played in your browser. Read the four stanzas under the stars, select **Enter the orchard**, and walk Lucas across the bridge with WASD, arrow keys, or the on-screen controls.

## Play Canal Orchard

From the repository root, run `npm ci` and `npm run dev`, then open the printed local address. The default game runs in your browser and does not need Unity. To try the optional Unity version, use `npm run dev:unity` with a licensed Unity 2022.3.22f1 editor. For a custom installation, set `UNITY_EDITOR` to the editor executable. The editable village is in `Art/Canal Orchard.blend`. The existing hosted browser and simulator demos remain the classic platformer, not a Unity WebGL build.

## Play the classic browser game locally

Use Node.js 22.12 or newer. From the repository root, start the live development server:

```sh
npm ci
npm run dev:classic
```

Open [Local Dev](http://127.0.0.1:5173/dev/). Styles and artwork update as you save. HTML and gameplay edits reload the page and restore saved progress. Move with the arrow keys or A and D. Jump with Space. On touchscreens, hold a direction and tap **Jump**. Reloading restores the current route and collected sparks.

## Run the iPhone Simulator app

On a Mac with Xcode and an installed iPhone simulator runtime, build the native wrapper from the repository root:

```sh
npm ci
node ios/build-web.mjs
sh ios/build-simulator.sh
```

After booting an iPhone simulator in Xcode, install and launch the app:

```sh
xcrun simctl install booted dist/ios/AglitWorld.app
xcrun simctl launch booted ai.aglit.world.demo
```

The app bundles the game and plays offline. Progress is saved in the app's web view. Rebuild to pick up source changes.

## Run the Android emulator app

With an existing Android emulator, JDK 21, Android SDK Platform 36 and Build Tools 36.0.0, run from the repository root:

```sh
sh android/build-emulator.sh
adb devices
adb -s EMULATOR_SERIAL install -r dist/android/AglitWorld.apk
adb -s EMULATOR_SERIAL shell am start -n ai.aglit.world.demo/.AglitWorldActivity
```

Replace `EMULATOR_SERIAL` with the booted emulator's serial. The debug build bundles the game, plays offline and keeps its progress in the app. Rebuild after editing the game.

## Run the Aglit demo

Read [AGENTS.md](AGENTS.md) before editing. The [demo walkthrough](.aglit/wiki/index.md) covers project sync, Review, Wiki, Pipelines, and device control. Use the [device walkthrough](.aglit/wiki/devices.md) to play the same candidate on desktop, iPhone, and Android.

- [Dev](https://aglit-ai.github.io/aglit-demo/dev/) follows the `dev-swarm` integration branch after its Aglit pipeline publishes.
- [Staging](https://aglit-ai.github.io/aglit-demo/staging/) shows the candidate for review.
- [Production](https://aglit-ai.github.io/aglit-demo/) shows the approved release.

Register the [release branch](https://github.com/Aglit-AI/aglit-demo/tree/codex/production-release) on an authorized device in the Production Demo Team. Each Pages URL has its own browser save. The [Dev preview guide](.aglit/wiki/dev-preview.md) covers branch updates and local preview.
