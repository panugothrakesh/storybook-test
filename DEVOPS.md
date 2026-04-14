# DEVOPS — Hosting Paper ⇄ Storybook Sync

This doc is everything you need to run the hosted Storybook with its "Sync from Paper" button working.

The system has three long-running pieces on one host:

1. **Paper desktop app** — open, logged in, with the *Logical ink* file on the *Storybook* page. Paper exposes its MCP server locally while it is running.
2. **Claude Code CLI** — logged in, able to reach the `paper` MCP server. Invoked headlessly by the sync bridge.
3. **Storybook + sync bridge** — `yarn dev:sync` (or two separate services) serving the static UI on `:6006` and the sync API on `:6007`.

---

## 1. Host requirements

- **macOS** (Sonoma 14 or newer). Paper is a macOS desktop app — no Linux build exists, so the host must be a Mac. Mac mini (M-series) or a cloud macOS runner (MacStadium, AWS EC2 `mac2.metal`, Scaleway Apple Silicon) both work.
- 8 GB RAM minimum, 16 GB recommended. Claude runs can spike CPU for a few minutes.
- A persistent user session — Paper and Claude must run as a logged-in GUI user (they cannot run as a launchd system daemon with no login). Use `loginwindow` auto-login + `caffeinate` so the session survives reboots.
- Outbound HTTPS to `api.anthropic.com` and `paper.design` (or whatever Paper uses for sync).
- Node 20+, Yarn 4 (via Corepack).

---

## 2. One-time machine setup

Run as the service user (let's call them `ci`):

```bash
# Homebrew + runtimes
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
brew install node@20 git
corepack enable

# Claude Code CLI
brew install anthropic/claude/claude     # or: npm i -g @anthropic-ai/claude-code
claude login                             # interactive — do this once while SSHed in with a GUI session
claude --version                         # sanity check

# Paper desktop
# Download the .dmg from https://paper.design, drag to /Applications, launch once, sign in.
# Open the "Logical ink" file and select the "Storybook" page.
# Leave Paper running. The MCP server it exposes is what Claude talks to.

# Verify MCP wiring (must list a `paper` entry):
claude mcp list
# If missing, add it at user scope so headless runs inherit it:
#   claude mcp add --scope user paper <command-from-paper-docs>
```

### Auto-login & keep-awake

1. System Settings → Users & Groups → set the `ci` user to auto-login.
2. System Settings → Lock Screen → Require password after lock: **Never**.
3. System Settings → Displays → Prevent automatic sleeping when the display is off.
4. Add a LaunchAgent that runs `caffeinate -dimsu` on login so the session can't idle-suspend.

---

## 3. Deploying the repo

```bash
sudo mkdir -p /srv && sudo chown ci /srv
cd /srv
git clone git@github.com:<org>/garden-storybook.git
cd garden-storybook
yarn install
yarn build-storybook     # produces ./storybook-static
```

Update the repo on every release by pulling and rebuilding. The sync bridge writes component files back into this working copy, so it must be writable by the service user and (optionally) committed/pushed by a post-sync hook — see §7.

---

## 4. Running the two services

### 4a. Storybook (static hosting)

The output of `yarn build-storybook` is a plain static site. Serve it with whatever you already use:

- **nginx / Caddy**: point a vhost at `/srv/garden-storybook/storybook-static`.
- **Cloudflare Pages / S3+CloudFront**: publish from CI, but then the Sync button still needs to reach the sync bridge running on the Mac host — so you'll need §5 (reverse proxy) regardless.

Important: if Storybook is served from a different origin than the sync bridge, you **must** override the bridge URL the addon calls. Add a `manager-head.html` at `.storybook/manager-head.html` before `build-storybook`:

```html
<script>window.__SYNC_SERVER__ = "https://sync.storybook.yourdomain.com";</script>
```

Rebuild and redeploy. The addon reads that global at load time.

### 4b. Sync bridge (`scripts/sync-server.mjs`)

Run it as a LaunchAgent so it restarts on crash and on login. Create `~/Library/LaunchAgents/com.garden.sync-server.plist`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>com.garden.sync-server</string>
  <key>WorkingDirectory</key><string>/srv/garden-storybook</string>
  <key>ProgramArguments</key>
  <array>
    <string>/opt/homebrew/bin/node</string>
    <string>scripts/sync-server.mjs</string>
  </array>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key><string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string>
    <key>SYNC_PORT</key><string>6007</string>
  </dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>/srv/garden-storybook/.logs/sync.out.log</string>
  <key>StandardErrorPath</key><string>/srv/garden-storybook/.logs/sync.err.log</string>
</dict>
</plist>
```

```bash
mkdir -p /srv/garden-storybook/.logs
launchctl load -w ~/Library/LaunchAgents/com.garden.sync-server.plist
curl -s http://localhost:6007/api/health    # → {"ok":true,"running":false}
```

---

## 5. Reverse proxy (nginx example)

Expose both services on clean HTTPS hostnames. The sync bridge needs CORS — the server already sends permissive headers, so the proxy only needs to pass them through:

```nginx
# storybook.yourdomain.com
server {
  listen 443 ssl http2;
  server_name storybook.yourdomain.com;
  root /srv/garden-storybook/storybook-static;
  index index.html;
  location / { try_files $uri $uri/ /index.html; }
}

# sync.storybook.yourdomain.com
server {
  listen 443 ssl http2;
  server_name sync.storybook.yourdomain.com;

  # SSE needs buffering off + long timeouts
  proxy_buffering off;
  proxy_read_timeout 1h;
  proxy_send_timeout 1h;

  location / {
    proxy_pass http://127.0.0.1:6007;
    proxy_http_version 1.1;
    proxy_set_header Connection "";
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }
}
```

Then set `window.__SYNC_SERVER__ = "https://sync.storybook.yourdomain.com"` in `manager-head.html` (see §4a).

---

## 6. Access control

The `/api/sync/start` endpoint spawns Claude Code with `--dangerously-skip-permissions` — anyone who can hit it can mutate the repo and burn Anthropic API credits. **Do not expose it publicly without auth.**

Options, pick one:

- **Cloudflare Access / Tailscale Funnel** in front of the `sync.*` hostname (recommended — zero code changes).
- **Basic auth at the reverse proxy.** Add `auth_basic` to the nginx server block and set `window.__SYNC_SERVER__` to `https://user:pass@sync…` (not great; browsers warn).
- **Shared secret header.** Add a check at the top of `sync-server.mjs` that rejects requests missing `x-sync-token: $TOKEN`, then patch the addon to attach it. Ask engineering if you need this — it's a 10-line change.

Minimum bar: the sync host must not be reachable from the public internet without one of these in place.

---

## 7. What happens when someone clicks "Sync from Paper"

1. Storybook addon → `POST https://sync.../api/sync/start`.
2. Bridge spawns `claude -p /sync --dangerously-skip-permissions` in the repo root.
3. Claude reads artboards via the `paper` MCP server (that's why Paper must be running) and writes/updates files under `src/components/**`.
4. Bridge streams stdout back to the addon via SSE (`/api/sync/events`) — the "Paper Sync" panel shows the live log.
5. When Claude exits, the bridge emits a `done` event with the exit code.

**What it does NOT do automatically:** commit, push, or rebuild Storybook. After a successful sync you still need to:

```bash
git -C /srv/garden-storybook add -A
git -C /srv/garden-storybook commit -m "chore: sync from paper"
git -C /srv/garden-storybook push
yarn --cwd /srv/garden-storybook build-storybook
# redeploy storybook-static/
```

You can wire this as a post-sync hook: add a second LaunchAgent watching `src/components/` with `fswatch` that runs the three commands above with debounce. Ask before automating the `git push` — engineering may want human review on design syncs.

---

## 8. Runbook

| Symptom                                       | Check                                                                                     |
|-----------------------------------------------|-------------------------------------------------------------------------------------------|
| Button shows "sync server unreachable"        | `curl https://sync.../api/health` · launchctl list \| grep sync-server                    |
| Click does nothing, bridge logs "tool not available: mcp__paper__*" | Paper not running, OR `paper` MCP not at user scope. `claude mcp list` as `ci`.    |
| Sync starts then hangs with no log output     | Claude is waiting for auth. SSH as `ci`, run `claude` interactively, re-login.            |
| Sync finishes with exit code ≠ 0              | Tail `/srv/garden-storybook/.logs/sync.err.log` and the event log in the Storybook panel. |
| Storybook doesn't show changes after sync     | Storybook is the *built* static site — you need to rebuild & redeploy (see §7).           |
| Paper crashed / Mac rebooted                  | Log in as `ci`; Paper + sync-server launch agents should recover. Re-open the Paper file. |

Logs:
- Sync bridge: `/srv/garden-storybook/.logs/sync.{out,err}.log`
- Claude per-run: bridge captures the full stdout stream; it's also in the addon panel's scrollback.

---

## 9. Environment variables

| Var                  | Default | Purpose                                      |
|----------------------|---------|----------------------------------------------|
| `SYNC_PORT`          | `6007`  | Port the bridge listens on                   |
| `ANTHROPIC_API_KEY`  | —       | Only needed if Claude CLI isn't `claude login`-ed; prefer the interactive login |

No secrets need to live in the repo.

---

## 10. Handoff checklist

- [ ] Mac host provisioned, auto-login + caffeinate configured
- [ ] Node 20, Yarn (via corepack), Claude CLI installed and `claude login` done
- [ ] Paper installed, signed in, *Logical ink* open on the *Storybook* page
- [ ] `claude mcp list` shows `paper` at user scope
- [ ] Repo cloned to `/srv/garden-storybook`, `yarn install` clean
- [ ] LaunchAgent for `sync-server` loaded and `/api/health` responds
- [ ] Reverse proxy serving `storybook.*` (static) and `sync.storybook.*` (bridge) over HTTPS
- [ ] Access control in front of `sync.storybook.*` (Cloudflare Access / Tailscale / basic auth)
- [ ] `manager-head.html` sets `window.__SYNC_SERVER__` to the public sync URL, Storybook rebuilt and redeployed
- [ ] Clicked the pink **Sync from Paper** button end-to-end once, saw the panel stream logs, saw component files update
