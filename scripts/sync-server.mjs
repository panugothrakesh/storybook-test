#!/usr/bin/env node
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const PORT = Number(process.env.SYNC_PORT || 6007);
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const state = {
  running: false,
  startedAt: null,
  finishedAt: null,
  exitCode: null,
  subscribers: new Set(),
  log: [],
};

function broadcast(event) {
  const line = `data: ${JSON.stringify(event)}\n\n`;
  state.log.push(event);
  if (state.log.length > 2000) state.log.shift();
  for (const res of state.subscribers) {
    try { res.write(line); } catch { /* ignore */ }
  }
}

function runSync() {
  if (state.running) return { ok: false, reason: "already-running" };
  state.running = true;
  state.startedAt = Date.now();
  state.finishedAt = null;
  state.exitCode = null;
  state.log = [];
  broadcast({ type: "start", at: state.startedAt });

  const child = spawn(
    "claude",
    ["-p", "/sync", "--dangerously-skip-permissions", "--output-format", "stream-json", "--verbose"],
    { cwd: REPO_ROOT, env: process.env },
  );

  const pipe = (stream, channel) => {
    let buf = "";
    stream.setEncoding("utf8");
    stream.on("data", (chunk) => {
      buf += chunk;
      let idx;
      while ((idx = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, idx);
        buf = buf.slice(idx + 1);
        if (!line.trim()) continue;
        broadcast({ type: channel, line });
      }
    });
    stream.on("end", () => {
      if (buf.trim()) broadcast({ type: channel, line: buf });
    });
  };
  pipe(child.stdout, "stdout");
  pipe(child.stderr, "stderr");

  child.on("error", (err) => {
    broadcast({ type: "error", message: err.message });
  });
  child.on("close", (code) => {
    state.running = false;
    state.finishedAt = Date.now();
    state.exitCode = code;
    broadcast({ type: "done", exitCode: code, at: state.finishedAt });
  });

  return { ok: true };
}

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type",
};

const server = createServer((req, res) => {
  if (req.method === "OPTIONS") { res.writeHead(204, corsHeaders); return res.end(); }

  if (req.url === "/api/health") {
    res.writeHead(200, { "content-type": "application/json", ...corsHeaders });
    return res.end(JSON.stringify({ ok: true, running: state.running }));
  }

  if (req.url === "/api/sync/status") {
    res.writeHead(200, { "content-type": "application/json", ...corsHeaders });
    return res.end(JSON.stringify({
      running: state.running,
      startedAt: state.startedAt,
      finishedAt: state.finishedAt,
      exitCode: state.exitCode,
    }));
  }

  if (req.method === "POST" && req.url === "/api/sync/start") {
    const result = runSync();
    res.writeHead(result.ok ? 200 : 409, { "content-type": "application/json", ...corsHeaders });
    return res.end(JSON.stringify(result));
  }

  if (req.url === "/api/sync/events") {
    res.writeHead(200, {
      "content-type": "text/event-stream",
      "cache-control": "no-cache",
      connection: "keep-alive",
      ...corsHeaders,
    });
    res.write(`: connected\n\n`);
    for (const evt of state.log) res.write(`data: ${JSON.stringify(evt)}\n\n`);
    state.subscribers.add(res);
    req.on("close", () => state.subscribers.delete(res));
    return;
  }

  res.writeHead(404, corsHeaders);
  res.end("not found");
});

server.listen(PORT, () => {
  console.log(`[sync-server] listening on http://localhost:${PORT}`);
  console.log(`[sync-server] repo: ${REPO_ROOT}`);
});
