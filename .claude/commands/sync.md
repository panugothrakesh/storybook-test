---
description: Sync components from Paper design canvas into Storybook
---

Delegate to the `paper-sync` subagent using the Agent tool. Pass this prompt:

> Sync the "{{PAPER_FILE}}" file → "{{STORYBOOK_PAGE}}" page into this repo following your protocol. Skip artboards tagged `[{{ADHOC_PAGE}}]`. Run tsc + lint before returning. Respond with the summary block only.
>
> (File and page names come from `paper.config.json` — if you are not reached via the sync server the templates will be literal; read the config and substitute.)

When the subagent returns, print its summary verbatim. Do not do the work yourself — the subagent owns the Paper MCP session.
