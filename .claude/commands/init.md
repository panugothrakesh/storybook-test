---
description: One-time setup for Paper ⇄ Storybook sync on this host
---

Verify and bootstrap the sync pipeline on the current machine so a click of the "Sync from Paper" button in Storybook produces updated components.

Checklist — perform each step and report pass/fail:

1. **Claude CLI present**: run `claude --version`. If missing, tell the user to install Claude Code.
2. **Paper MCP registered for this project**: run `claude mcp list` and confirm a `paper` entry exists. If not, instruct the user to add it (the Paper desktop app registers it automatically when installed and logged in).
3. **Paper desktop open** on the file + page declared in `paper.config.json` (defaults: `fileName: "Logical ink"`, `storybookPage: "Storybook"`). Ask the user to confirm — you cannot detect this programmatically. If this repo is being set up on a new machine with a different Paper file, instruct them to edit `paper.config.json` first, then re-run this.
4. **Dependencies installed**: if `node_modules` is missing or stale, run `yarn install`.
5. **Sync server reachable**: start `yarn sync:server` in the background on port 6007, `curl -fsS http://localhost:6007/api/health`, then stop it. It should respond `{"ok":true}`.
6. **Storybook addon wired**: confirm `.storybook/main.ts` lists `./sync-addon` in `addons`.
7. **Dry run**: execute `/sync` once to verify Paper MCP tools are reachable from a headless Claude run. If the first tool call fails with "tool not available", the MCP server isn't connected to headless runs — instruct the user to run `claude mcp list` and add `paper` at user scope (`claude mcp add --scope user ...`).

When all checks pass, tell the user: run `yarn dev:sync` to start Storybook + sync server together, then click the pink **Sync from Paper** button in the Storybook toolbar.
