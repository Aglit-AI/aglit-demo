---
type: walkthrough
title: Lantern Line demo
description: Ship a small platformer change through Aglit from first edit to approved release.
tags: [demo, projects, review, pipelines]
---

Start with [project setup](setup.md). For a first change, move the first Ravine spark a few pixels in `site/levels.js` and collect it in a fresh run.

| Show | Do it with Lantern Line |
| --- | --- |
| Project sync | Edit the spark in the registered shared folder. Open the project on a second authorized computer and observe the change before pushing. |
| Tasks and collaboration | Give one teammate the edit and another the touch playthrough. Record the intended result and attach fresh proof to the task. |
| Review | Open the project’s Review tab. Try the Endless Run and Personal best features, then inspect their commit guides and diffs. |
| Dev preview | Push a change to `dev-swarm` and watch the open [Dev preview](dev-preview.md) update after Pages publishes it. |
| Wiki | Open the project’s Wiki tab and follow the [device walkthrough](devices.md). |
| Pipelines and approvals | Follow the commit through build and staging. Follow [Releases](releases.md) to verify the candidate and approve it for production. |
| Multi-device control | Open the staging game in a desktop browser, iPhone Safari, and the Android emulator’s browser. Switch between the device streams in Aglit and play on each. |

Project sync shares source files. Browser progress stays with the browser and release channel.
