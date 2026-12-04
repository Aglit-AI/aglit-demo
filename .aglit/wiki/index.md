---
type: walkthrough
title: Cloverpost demo
description: Ship a small farming-game change through Aglit from first edit to approved release.
tags: [demo, projects, review, pipelines]
---

Start with the [project setup](setup.md). For a first change, adjust the starting radish supply in `site/crops.js` and check the seed shelf in a fresh browser session.

| Show | Do it with Cloverpost |
| --- | --- |
| Project sync | Edit the crop in the registered shared folder. Have another authorized computer open that project and observe the change before you push it. |
| Tasks and collaboration | Give one employee the edit and a second employee the touch playthrough. State the expected result and record fresh proof on the task. |
| Review | Open the project’s Review tab and inspect the commit guide and changed crop value. Open the pull request to discuss and merge the change. |
| Wiki | Open the project’s Wiki tab and follow [the device walkthrough](devices.md) from there. |
| Pipelines and approvals | Follow the new commit through build and staging. In [Releases](releases.md), verify the commit and approve that candidate for production. |
| Multi-device control | Open the staging game on an authorized desktop, physical iPhone, and Android emulator. From Aglit, switch device streams and drive each one. |

Project sync shares source files. Game progress is per browser and release channel.
