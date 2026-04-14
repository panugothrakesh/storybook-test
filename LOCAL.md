# Local setup — Paper ⇄ Storybook on your Mac

Five steps. If any fails, see Troubleshooting.

## 1. Prereqs (one time)

```bash
claude --version       # must exist; if not: brew install anthropic/claude/claude
claude mcp list        # must show a `paper` entry
```

If `paper` isn't listed, open Paper desktop once (it registers its MCP server automatically), then re-run `claude mcp list`. If still missing, add at user scope per Paper's docs — user scope is required so headless runs inherit it.

## 2. Open Paper

- Launch **Paper desktop**.
- Open the **Logical ink** file.
- Select the **Storybook** page.
- Leave it open. The MCP server only runs while Paper is running.

## 3. Install deps

```bash
yarn install
```

## 4. Start both processes

```bash
yarn dev:sync
```

This runs Storybook on [http://localhost:6006](http://localhost:6006) and the sync bridge on `:6007` in one terminal.

## 5. Click the button

Open [http://localhost:6006](http://localhost:6006). Top toolbar has a pink **Sync from Paper** button. Click it. The **Paper Sync** panel at the bottom streams the live log. When it finishes, Vite HMR refreshes the stories.

## ADHOC convention

Artboards named with `[ADHOC]` (or prefixed `ADHOC `) are skipped by the sync agent — they're in-progress and not ready to promote. Remove the tag in Paper when a component is done; the next sync will pick it up.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Button shows "sync server unreachable" | `yarn sync:server` not running. Use `yarn dev:sync`. |
| Log shows "tool not available: mcp__paper__*" | Paper isn't open, or `paper` MCP is project-scoped not user-scoped. Re-run `claude mcp list`. |
| Button does nothing | Open DevTools → Network; if POST to `:6007/api/sync/start` is blocked, check that nothing else is bound to 6007 (`lsof -ti:6007`). |
| Sync finishes with exit ≠ 0 | Read the log in the panel — the last lines have the tsc/lint failure. |
| Want to run without the button | `yarn sync` runs the same thing in your terminal. |
