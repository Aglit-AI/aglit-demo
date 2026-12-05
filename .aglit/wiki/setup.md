---
type: guide
title: Register and share the project
description: Put one checkout on the source computer and open that project on the demo team's other devices.
tags: [setup, projects, sync, wiki]
---

On the approved source computer, use the team’s existing checkout or create its initial checkout of [Aglit-AI/aglit-demo](https://github.com/Aglit-AI/aglit-demo). In the signed-in team, register the existing `aglit-demo` folder through Projects setup, or use the current Aglit CLI on that source computer:

```sh
aglit repos register ./aglit-demo --team TEAM_ID
```

Use the target team’s identifier locally. Keep source access limited to the intended team and keep the source computer online. On another authorized computer, open the registered project through Aglit. Check that a saved change to `site/levels.js` appears in the second computer’s project view before pushing it. On mobile, open the shared folder from **Files** in Aglit where available.

On the project screen, use **Review** for the `dev-swarm` comparison against `main`, **Wiki** for these pages, and **Pipelines** for the device’s release run. The [Aglit docs](https://aglit.ai/docs) cover project setup and device enrollment.
