---
description: Sync components from Paper design canvas into Storybook
---

Delegate to the `paper-sync` subagent using the Agent tool. Pass this prompt:

> Sync the Logical ink → Storybook page into this repo following your protocol. Skip artboards tagged `[ADHOC]`. Run tsc + lint before returning. Respond with the summary block only.

When the subagent returns, print its summary verbatim. Do not do the work yourself — the subagent owns the Paper MCP session.
