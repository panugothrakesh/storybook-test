# Hosting at `rakesh-paper.dealpulley.com`

The addon now picks its sync server automatically:

| Storybook URL                               | Sync server it calls                          |
|---------------------------------------------|-----------------------------------------------|
| `http://localhost:6006`                     | `http://localhost:6007` (direct)              |
| `https://rakesh-paper.dealpulley.com/…`     | `https://rakesh-paper.dealpulley.com/sync-api` (same-origin, proxied) |
| anything else                               | `${origin}/sync-api`                          |
| override                                    | `window.__SYNC_SERVER__` in `manager-head.html` |

So for your hosted URL you only need **one** thing on the server: an nginx location block that proxies `/sync-api/*` to the sync bridge running on `localhost:6007`.

## 1. Run the sync bridge on the host

Same as local — the bridge must run on the machine that also has Paper open + Claude logged in:

```bash
cd /srv/garden-storybook      # or wherever the repo lives on that host
yarn dev:sync                 # or just `yarn sync:server` + serve built storybook separately
```

For production, use the LaunchAgent plist from [DEVOPS.md §4b](DEVOPS.md) so it survives reboots.

## 2. nginx config

Add to the server block that already serves `rakesh-paper.dealpulley.com`:

```nginx
server {
  listen 443 ssl http2;
  server_name rakesh-paper.dealpulley.com;

  # ... your existing cert + root config ...

  # Storybook (static build, or proxy to :6006 in dev)
  location / {
    root /srv/garden-storybook/storybook-static;
    try_files $uri $uri/ /index.html;
    # Or, if serving dev server:
    # proxy_pass http://127.0.0.1:6006;
    # proxy_http_version 1.1;
    # proxy_set_header Upgrade $http_upgrade;
    # proxy_set_header Connection "upgrade";
  }

  # Sync bridge — strip the /sync-api prefix and forward to :6007
  location /sync-api/ {
    proxy_pass http://127.0.0.1:6007/;

    # SSE needs buffering off and long timeouts
    proxy_buffering off;
    proxy_cache off;
    proxy_read_timeout 1h;
    proxy_send_timeout 1h;
    proxy_http_version 1.1;
    proxy_set_header Connection "";
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }
}
```

Key details:
- The trailing slash on `proxy_pass http://127.0.0.1:6007/` **strips** `/sync-api` before forwarding, so `/sync-api/api/sync/start` hits `:6007/api/sync/start`.
- `proxy_buffering off` is mandatory — without it the SSE log stream to the Paper Sync panel will arrive in one chunk after the run ends, making the live log useless.
- 1h timeouts because a full sync can take 3–5 min and SSE connections are long-lived.

Reload: `sudo nginx -t && sudo systemctl reload nginx`.

## 3. Lock it down

`POST /sync-api/api/sync/start` spawns `claude --dangerously-skip-permissions` and burns API credits. Do not leave it open. Pick one:

**a) Cloudflare Access** in front of the hostname (recommended — zero code).

**b) nginx basic auth** on just the sync routes:

```nginx
  location /sync-api/ {
    auth_basic "sync";
    auth_basic_user_file /etc/nginx/.htpasswd-sync;
    # … proxy_pass as above …
  }
```

Then create the file: `sudo htpasswd -c /etc/nginx/.htpasswd-sync rakesh`.

The browser will prompt once per session when you first click the button.

**c) Shared secret.** Tell me and I'll add a `x-sync-token` header check to both the server and the addon — ~10 lines.

## 4. Verify

From your laptop:

```bash
curl -s https://rakesh-paper.dealpulley.com/sync-api/api/health
# → {"ok":true,"running":false}
```

Open https://rakesh-paper.dealpulley.com/ — the toolbar button should be pink (not red "Sync offline"). Click it, flip the panel to **History**, and the next run will show up there with the files that changed.

## 5. Troubleshooting

| Symptom                                                        | Check                                                                                      |
|----------------------------------------------------------------|--------------------------------------------------------------------------------------------|
| Button shows "Sync offline" on the hosted site                 | `curl https://…/sync-api/api/health` — if 404, the nginx location block isn't live. If connection refused, the bridge isn't running on the host. |
| Live log shows nothing until the run ends                      | `proxy_buffering off` is missing from the `/sync-api/` block.                              |
| CORS errors in DevTools                                        | Shouldn't happen since same-origin. If it does, `window.__SYNC_SERVER__` was set wrong.    |
| History empty but terminal shows the bridge spawned claude     | `claude mcp list` on the server doesn't include `paper` — Paper MCP isn't attached to the headless run. |
| 502 / 504 from nginx during long syncs                         | Raise `proxy_read_timeout` / `proxy_send_timeout`.                                         |
