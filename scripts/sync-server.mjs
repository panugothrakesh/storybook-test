#!/usr/bin/env node
//
// Paper ↔ Storybook sync bridge.
//
// Endpoints:
//   GET  /api/health
//   GET  /api/sync/status            — paper → storybook run state
//   POST /api/sync/start             — kick off paper → storybook sync
//   GET  /api/sync/events            — SSE log stream
//   GET  /api/sync/history           — SYNC_HISTORY.md
//
//   GET  /api/adhoc/stories          — all stories + their tags
//   POST /api/adhoc/flag             — add `adhoc` tag (+optional note)
//   POST /api/adhoc/unflag           — remove `adhoc` tag (approve)
//   POST /api/adhoc/note             — update note on a flagged story
//   POST /api/adhoc/push             — push flagged stories → Paper ADHOC page
//   POST /api/adhoc/pull             — pull Paper ADHOC artboards → stories
//
//   GET  /api/adhoc/git-status       — branch + dirty files
//   POST /api/adhoc/commit           — git add + commit (paths optional)

import { spawn, execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { basename, dirname, relative, resolve } from "node:path";

import {
  listStories,
  listAdhocStories,
  findStoryById,
  addAdhocTag,
  removeAdhocTag,
  setAdhocNote,
} from "./adhoc-tags.mjs";
import { lintAll, lintFile, listComponentFiles, summariseViolations } from "./semantic-lint.mjs";
import { extractKeepSet, listDiskComponents, plan as planPrune, executePrune } from "./prune.mjs";

const PORT = Number(process.env.SYNC_PORT || 6007);
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SYNC_PROMPT_PATH = resolve(REPO_ROOT, ".claude/sync-prompt.md");
const PUSH_PROMPT_PATH = resolve(REPO_ROOT, ".claude/adhoc-push-prompt.md");
const PULL_PROMPT_PATH = resolve(REPO_ROOT, ".claude/adhoc-pull-prompt.md");
const PRUNE_PROMPT_PATH = resolve(REPO_ROOT, ".claude/prune-prompt.md");
const HISTORY_PATH = resolve(REPO_ROOT, "SYNC_HISTORY.md");
const CONFIG_PATH = resolve(REPO_ROOT, "paper.config.json");
const TIMEOUT_MS = Number(process.env.SYNC_TIMEOUT_MS || 15 * 60 * 1000);

// ---------- Paper config (single source of truth for Paper file + page names) ----------

const DEFAULT_CONFIG = { fileName: "Logical ink", storybookPage: "Storybook", adhocPage: "ADHOC" };

function loadPaperConfig() {
  if (!existsSync(CONFIG_PATH)) {
    console.warn(`[sync-server] paper.config.json missing at ${CONFIG_PATH} — using defaults ${JSON.stringify(DEFAULT_CONFIG)}`);
    return { ...DEFAULT_CONFIG, _source: "defaults" };
  }
  try {
    const raw = JSON.parse(readFileSync(CONFIG_PATH, "utf8"));
    const cfg = { ...DEFAULT_CONFIG, ...raw };
    for (const k of ["fileName", "storybookPage", "adhocPage"]) {
      if (!cfg[k] || typeof cfg[k] !== "string") {
        console.warn(`[sync-server] paper.config.json missing "${k}" — falling back to "${DEFAULT_CONFIG[k]}"`);
        cfg[k] = DEFAULT_CONFIG[k];
      }
    }
    cfg._source = CONFIG_PATH;
    return cfg;
  } catch (e) {
    console.warn(`[sync-server] paper.config.json is invalid (${e.message}) — using defaults`);
    return { ...DEFAULT_CONFIG, _source: `invalid-fallback: ${e.message}` };
  }
}

// Substitute {{PAPER_FILE}} / {{STORYBOOK_PAGE}} / {{ADHOC_PAGE}} in a prompt.
function renderPrompt(template, cfg) {
  return template
    .replaceAll("{{PAPER_FILE}}", cfg.fileName)
    .replaceAll("{{STORYBOOK_PAGE}}", cfg.storybookPage)
    .replaceAll("{{ADHOC_PAGE}}", cfg.adhocPage);
}

// ---------- broadcast / state (shared across sync + push + pull) ----------

const state = {
  running: false,
  runKind: null, // "sync" | "push" | "pull"
  startedAt: null,
  finishedAt: null,
  exitCode: null,
  subscribers: new Set(),
  log: [],
  summary: null,
};

const ts = () => new Date().toISOString().slice(11, 23);
const log = (...a) => console.log(`[sync ${ts()}]`, ...a);

function broadcast(event) {
  const line = `data: ${JSON.stringify(event)}\n\n`;
  state.log.push(event);
  if (state.log.length > 5000) state.log.shift();
  for (const res of state.subscribers) {
    try { res.write(line); } catch { /* ignore */ }
  }
}

// ---------- git helpers ----------

function gitSnapshot() {
  try { return execFileSync("git", ["rev-parse", "HEAD"], { cwd: REPO_ROOT }).toString().trim(); }
  catch { return null; }
}

function gitStatusSummary() {
  try {
    const branch = execFileSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd: REPO_ROOT }).toString().trim();
    const porcelain = execFileSync("git", ["status", "--porcelain"], { cwd: REPO_ROOT }).toString().trim();
    const files = porcelain ? porcelain.split("\n").filter(Boolean).map((l) => l.slice(3)) : [];
    return { branch, clean: files.length === 0, files };
  } catch (e) {
    return { branch: null, clean: true, files: [], error: e.message };
  }
}

function gitChangesSince(prevHead) {
  try {
    const porcelain = execFileSync("git", ["status", "--porcelain"], { cwd: REPO_ROOT }).toString().trim();
    const files = porcelain.split("\n").filter(Boolean).map((l) => l.slice(3));
    let diffstat = "";
    try { diffstat = execFileSync("git", ["diff", "--stat", "--", "src"], { cwd: REPO_ROOT }).toString().trim(); } catch {}
    return { files, diffstat, head: gitSnapshot(), prevHead };
  } catch { return { files: [], diffstat: "", head: null, prevHead }; }
}

// ---------- history ----------

const extractSummary = (out) => {
  const m = out.match(/=== (?:SYNC|PUSH|PULL) SUMMARY ===([\s\S]*?)=== END (?:SYNC|PUSH|PULL) SUMMARY ===/);
  return m ? m[1].trim() : null;
};

// Parse the PULL SUMMARY block and return an array of storyIds that Claude
// reported as "Missing" (their artboard was deleted from the ADHOC page).
// Returns null if no PULL SUMMARY block was found.
function extractPullSummary(text) {
  const m = text.match(/=== PULL SUMMARY ===([\s\S]*?)=== END PULL SUMMARY ===/);
  if (!m) return null;
  const block = m[1];
  const missing = [];
  const missingLine = block.match(/^Missing:\s*(.+)$/m);
  if (missingLine) {
    const val = missingLine[1].trim();
    if (val && val.toLowerCase() !== "none") {
      for (const item of val.split(",")) {
        const trimmed = item.trim();
        if (!trimmed || trimmed.toLowerCase() === "none") continue;
        // Story IDs are kebab-case with "--" separator; no spaces.
        // Format: "storyId (reason text)" — grab the first whitespace-free token.
        const idMatch = trimmed.match(/^(\S+)/);
        if (idMatch) missing.push(idMatch[1]);
      }
    }
  }
  return { missing };
}

function writeHistoryEntry(entry) {
  const header = `## ${entry.when}  ·  ${entry.kind}  ·  exit ${entry.exitCode}  ·  ${entry.durationSec}s\n\n`;
  const summary = entry.summary ? `\`\`\`\n${entry.summary}\n\`\`\`\n\n` : `_(no summary block emitted — check server logs)_\n\n`;
  const changed = entry.changes.files.length
    ? `**Changed files (${entry.changes.files.length}):**\n\n${entry.changes.files.map((f) => `- \`${f}\``).join("\n")}\n\n${entry.changes.diffstat ? "```\n" + entry.changes.diffstat + "\n```\n\n" : ""}`
    : `_No file changes detected._\n\n`;
  const commit = entry.changes.head ? `HEAD: \`${entry.changes.head.slice(0, 10)}\`${entry.changes.prevHead && entry.changes.prevHead !== entry.changes.head ? ` (was \`${entry.changes.prevHead.slice(0, 10)}\`)` : ""}\n\n` : "";
  const body = header + commit + summary + changed + "---\n\n";

  if (!existsSync(HISTORY_PATH)) {
    writeFileSync(HISTORY_PATH, `# Sync history\n\nAutogenerated — most recent run on top.\n\n`);
  }
  const existing = readFileSync(HISTORY_PATH, "utf8");
  const headPart = existing.includes("\n##") ? existing.split("\n##")[0] + "\n" : existing;
  const tail = existing.includes("\n##") ? "##" + existing.split("\n##").slice(1).join("\n##") : "";
  writeFileSync(HISTORY_PATH, headPart + body + tail);
}

// ---------- Claude runner (shared by sync / push / pull) ----------

function runClaude({ kind, promptPath, contextPrompt, inlinePrompt }) {
  if (state.running) return { ok: false, reason: "already-running", runKind: state.runKind };
  // Accept either an inline prompt string or a prompt file path.
  if (!inlinePrompt && !existsSync(promptPath)) return { ok: false, reason: `${promptPath} missing` };

  const cfg = loadPaperConfig();
  const basePrompt = inlinePrompt ?? renderPrompt(readFileSync(promptPath, "utf8"), cfg);
  const renderedContext = contextPrompt ? renderPrompt(contextPrompt, cfg) : "";
  const prompt = renderedContext ? `${basePrompt}\n\n---\n\n${renderedContext}` : basePrompt;
  broadcast({ type: "stdout", line: `▶ paper config: file="${cfg.fileName}", storybook="${cfg.storybookPage}", adhoc="${cfg.adhocPage}" (${cfg._source === CONFIG_PATH ? "paper.config.json" : cfg._source})` });
  const prevHead = gitSnapshot();

  state.running = true;
  state.runKind = kind;
  state.startedAt = Date.now();
  state.finishedAt = null;
  state.exitCode = null;
  state.log = [];
  state.summary = null;
  broadcast({ type: "start", kind, at: state.startedAt });

  // Preflight — report whether Paper MCP is attached.
  try {
    const mcpList = execFileSync("claude", ["mcp", "list"], { cwd: REPO_ROOT }).toString().trim();
    broadcast({ type: "stdout", line: `▶ claude mcp list:\n${mcpList}` });
    if (!/\bpaper\b/i.test(mcpList)) {
      broadcast({ type: "stdout", line: `⚠ warning: no "paper" entry in claude mcp list — Paper MCP may not be attached to this run` });
    }
  } catch (e) {
    broadcast({ type: "stdout", line: `⚠ could not run \`claude mcp list\`: ${e.message}` });
  }

  const args = ["-p", prompt, "--dangerously-skip-permissions", "--verbose"];
  log(`spawning (${kind}): claude -p <${prompt.length} chars>`);
  // `stdio: ['ignore', ...]` signals "no stdin coming" so claude doesn't
  // print its 3-second-no-stdin warning on every run.
  const child = spawn("claude", args, {
    cwd: REPO_ROOT,
    env: process.env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  broadcast({ type: "stdout", line: `▶ ${kind} pid ${child.pid} started` });

  const killer = setTimeout(() => {
    broadcast({ type: "stdout", line: `⚠ timeout after ${TIMEOUT_MS / 1000}s — killing process` });
    try { child.kill("SIGKILL"); } catch {}
  }, TIMEOUT_MS);

  let combined = "";
  const pipe = (stream, channel) => {
    let buf = "";
    stream.setEncoding("utf8");
    stream.on("data", (chunk) => {
      combined += chunk;
      buf += chunk;
      let idx;
      while ((idx = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, idx);
        buf = buf.slice(idx + 1);
        if (!line.trim()) continue;
        console.log(`[${kind} ${ts()}] ${channel} | ${line}`);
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
    if (err.code === "ENOENT") broadcast({ type: "error", message: "`claude` CLI not found on PATH" });
    else broadcast({ type: "error", message: err.message });
  });

  child.on("close", (code) => {
    clearTimeout(killer);
    state.running = false;
    state.finishedAt = Date.now();
    state.exitCode = code;
    const durationSec = ((state.finishedAt - state.startedAt) / 1000).toFixed(1);
    const summary = extractSummary(combined);
    state.summary = summary;
    const changes = gitChangesSince(prevHead);

    // Detect common failure signatures so the panel surfaces an actionable
    // message instead of just "exit 1".
    const authFailed = /Failed to authenticate|authentication_error|401.*authentication/i.test(combined);
    const runFailed = code !== 0;
    if (authFailed) {
      broadcast({
        type: "error",
        message: "Sub-Claude failed to authenticate. The sync server spawned `claude` as a subprocess and it returned 401. Run `claude login` in the terminal where you started `yarn sync:server` (or export a valid ANTHROPIC_API_KEY), then try again.",
      });
    }

    // If the run failed (auth, timeout, claude errored), skip the tree-
    // mutating side effects. Running lint on a half-dead tree and
    // auto-flagging stale components that were SUPPOSED to be pruned
    // is exactly the wrong thing to do.
    if (runFailed) {
      broadcast({ type: "stdout", line: `▶ run failed (exit ${code}) — skipping prune + lint. Fix the failure above and re-run.` });
    }

    // Post-sync prune: Paper is the source of truth.
    // Parse the KEEP SET block Claude emitted, then deterministically
    // delete any component dir not in the list.
    if (!runFailed && (kind === "sync" || kind === "prune")) {
      try {
        const keep = extractKeepSet(combined);
        const disk = listDiskComponents(REPO_ROOT);
        const p = planPrune(keep, disk);
        if (p.abort) {
          broadcast({ type: "stdout", line: `▶ prune: skipped — ${p.abort}` });
        } else {
          const r = executePrune(REPO_ROOT, p);
          if (r.deleted.length) {
            broadcast({
              type: "stdout",
              line: `▶ prune: deleted ${r.deleted.length} stale ${r.deleted.length === 1 ? "component" : "components"}`,
            });
            for (const d of r.deleted) {
              broadcast({ type: "stdout", line: `   pruned: ${d.tier}/${d.name}` });
            }
            if (r.index.changed) {
              broadcast({
                type: "stdout",
                line: `   src/index.ts: removed ${r.index.removed} export line${r.index.removed === 1 ? "" : "s"}${r.index.added.length ? `, added ${r.index.added.length}` : ""}`,
              });
            }
          } else {
            broadcast({ type: "stdout", line: `▶ prune: clean — ${p.kept.length} component${p.kept.length === 1 ? "" : "s"} match Paper` });
          }
        }
      } catch (e) {
        broadcast({ type: "stdout", line: `⚠ prune failed: ${e.message}` });
      }
    }

    try {
      writeHistoryEntry({
        when: new Date(state.startedAt).toISOString(),
        kind,
        exitCode: code,
        durationSec,
        summary,
        changes: gitChangesSince(prevHead), // re-read post-prune
      });
      broadcast({ type: "stdout", line: `▶ SYNC_HISTORY.md updated` });
    } catch (e) {
      broadcast({ type: "stdout", line: `⚠ history write failed: ${e.message}` });
    }

    // Post-sync lint: scan every component, auto-flag stories of
    // violating ones with source="lint" severity="danger".
    // Only after a SUCCESSFUL paper → storybook sync.
    if (!runFailed && kind === "sync") {
      try {
        const result = autoFlagFromLint();
        if (result.flagged.length) {
          broadcast({
            type: "stdout",
            line: `▶ semantic lint: auto-flagged ${result.flagged.length} stor${result.flagged.length === 1 ? "y" : "ies"} (${result.componentCount} component${result.componentCount === 1 ? "" : "s"} violating)`,
          });
          for (const f of result.flagged) {
            broadcast({ type: "stdout", line: `   danger · ${f.id} · ${f.note}` });
          }
        } else {
          broadcast({ type: "stdout", line: `▶ semantic lint: clean — no violations` });
        }
      } catch (e) {
        broadcast({ type: "stdout", line: `⚠ semantic lint failed: ${e.message}` });
      }
    }

    // Post-fix lint: re-run the linter so auto-lint flags are cleared for any
    // component where Claude resolved the violations. Works the same as the
    // post-sync lint step but triggered by the "fix" kind.
    if (!runFailed && kind === "fix") {
      try {
        const result = autoFlagFromLint();
        if (result.cleared.length) {
          broadcast({
            type: "stdout",
            line: `▶ fix: cleared ${result.cleared.length} lint flag${result.cleared.length === 1 ? "" : "s"}: ${result.cleared.join(", ")}`,
          });
        }
        if (result.flagged.length) {
          broadcast({
            type: "stdout",
            line: `▶ fix: ${result.flagged.length} violation${result.flagged.length === 1 ? "" : "s"} still remaining (partial fix?)`,
          });
        }
        if (!result.cleared.length && !result.flagged.length) {
          broadcast({ type: "stdout", line: `▶ fix: all violations resolved — component is clean` });
        }
      } catch (e) {
        broadcast({ type: "stdout", line: `⚠ post-fix lint failed: ${e.message}` });
      }
    }

    // Post-pull auto-unflag: if the designer deleted an artboard from the
    // ADHOC page, Claude reports it as "Missing:" in the PULL SUMMARY.
    // We auto-remove the `adhoc` tag so the story leaves the queue without
    // requiring the user to click "Approve" for something that no longer exists.
    if (!runFailed && kind === "pull") {
      try {
        const ps = extractPullSummary(combined);
        if (ps && ps.missing.length) {
          let unFlagged = 0;
          for (const storyId of ps.missing) {
            try {
              removeAdhocTag(REPO_ROOT, storyId);
              unFlagged++;
              broadcast({ type: "stdout", line: `▶ pull: auto-unflagged "${storyId}" (artboard deleted from Paper)` });
            } catch (e) {
              broadcast({ type: "stdout", line: `⚠ pull: could not unflag "${storyId}": ${e.message}` });
            }
          }
          if (unFlagged) {
            broadcast({
              type: "stdout",
              line: `▶ pull: ${unFlagged} stor${unFlagged === 1 ? "y" : "ies"} auto-unflagged — artboard${unFlagged === 1 ? "" : "s"} no longer on Paper ADHOC page`,
            });
          }
        }
      } catch (e) {
        broadcast({ type: "stdout", line: `⚠ pull summary parse failed: ${e.message}` });
      }
    }

    broadcast({ type: "done", kind, exitCode: code, at: state.finishedAt, changedFiles: changes.files, authFailed });
  });

  return { ok: true, kind };
}

// ---------- HTTP ----------

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type",
};

function sendJson(res, code, body) {
  res.writeHead(code, { "content-type": "application/json", ...corsHeaders });
  res.end(JSON.stringify(body));
}

function readJson(req, res, cb) {
  let chunks = "";
  req.setEncoding("utf8");
  req.on("data", (c) => {
    chunks += c;
    if (chunks.length > 64 * 1024) req.destroy();
  });
  req.on("end", () => {
    try { cb(chunks ? JSON.parse(chunks) : {}); }
    catch (e) { sendJson(res, 400, { ok: false, error: `invalid JSON: ${e.message}` }); }
  });
}

const server = createServer((req, res) => {
  console.log(`[sync ${ts()}] ${req.method} ${req.url} from ${req.socket.remoteAddress}`);
  if (req.method === "OPTIONS") { res.writeHead(204, corsHeaders); return res.end(); }

  // ---------- health ----------
  if (req.url === "/api/health") {
    return sendJson(res, 200, { ok: true, running: state.running, runKind: state.runKind });
  }

  if (req.url === "/api/paper/config") {
    return sendJson(res, 200, loadPaperConfig());
  }

  // ---------- paper → storybook sync ----------
  if (req.url === "/api/sync/status") {
    return sendJson(res, 200, {
      running: state.running,
      runKind: state.runKind,
      startedAt: state.startedAt,
      finishedAt: state.finishedAt,
      exitCode: state.exitCode,
      summary: state.summary,
    });
  }

  if (req.method === "POST" && req.url === "/api/sync/start") {
    const result = runClaude({ kind: "sync", promptPath: SYNC_PROMPT_PATH });
    return sendJson(res, result.ok ? 200 : 409, result);
  }

  // Force a prune without a full sync: spawn a lightweight Claude that
  // only enumerates Paper and emits KEEP SET; the close-handler above
  // parses it and deletes.
  if (req.method === "POST" && req.url === "/api/sync/prune") {
    const result = runClaude({ kind: "prune", promptPath: PRUNE_PROMPT_PATH });
    return sendJson(res, result.ok ? 200 : 409, result);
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

  if (req.url === "/api/sync/history") {
    const body = existsSync(HISTORY_PATH) ? readFileSync(HISTORY_PATH, "utf8") : "# Sync history\n\n_(no runs yet)_\n";
    res.writeHead(200, { "content-type": "text/markdown", ...corsHeaders });
    return res.end(body);
  }

  // ---------- ADHOC: list / flag / unflag / note ----------
  if (req.url === "/api/adhoc/stories") {
    return sendJson(res, 200, { stories: listStories(REPO_ROOT) });
  }

  if (req.url === "/api/adhoc/lint") {
    const byComponent = lintAll(REPO_ROOT);
    const summary = {};
    for (const [comp, vs] of Object.entries(byComponent)) {
      summary[comp] = { count: vs.length, top: vs[0], all: vs };
    }
    return sendJson(res, 200, { byComponent: summary });
  }

  if (req.method === "POST" && req.url === "/api/adhoc/lint/run") {
    try {
      const r = autoFlagFromLint();
      sendJson(res, 200, r);
    } catch (e) { sendJson(res, 500, { ok: false, error: e.message }); }
    return;
  }

  // POST /api/adhoc/lint/fix { storyId }
  // Spawns Claude to apply mechanical fixes for semantic-lint violations
  // directly in the component source. Unlike the ADHOC push/pull flow (which
  // goes through Paper), this is a pure code-level operation — no design tool
  // involvement. After Claude exits, autoFlagFromLint() re-runs and clears
  // any stories whose component is now clean.
  if (req.method === "POST" && req.url === "/api/adhoc/lint/fix") {
    return readJson(req, res, (body) => {
      const storyId = body?.storyId;
      if (!storyId) return sendJson(res, 400, { ok: false, error: "storyId required" });

      const story = findStoryById(REPO_ROOT, storyId);
      if (!story) return sendJson(res, 404, { ok: false, error: `story not found: ${storyId}` });

      // Locate the component file (e.g. src/components/organisms/PopupModal/PopupModal.tsx)
      const componentName = story.component;
      const allCompFiles = listComponentFiles(REPO_ROOT);
      const compFile = allCompFiles.find(
        (f) => basename(f, ".tsx") === componentName && basename(dirname(f)) === componentName
      );
      if (!compFile) {
        return sendJson(res, 404, { ok: false, error: `component file not found for ${componentName}` });
      }

      // Get current violations — if already clean, nothing to do.
      const violations = lintFile(REPO_ROOT, compFile);
      if (!violations.length) {
        return sendJson(res, 200, { ok: true, alreadyClean: true, message: "No violations — run semantic lint to clear the flag" });
      }

      const relFile = relative(REPO_ROOT, compFile);
      const violationList = violations
        .map((v, i) =>
          `${i + 1}. [${v.severity.toUpperCase()}] ${v.rule} at line ${v.line}\n   ${v.message}\n   actual: ${v.actual} · expected: ${v.expected}`
        )
        .join("\n\n");

      const inlinePrompt = `Fix semantic design-system violations in \`${relFile}\`.

## Violations to fix

${violationList}

## Fix rules

**raw-hex-with-token** — Replace raw hex with the semantic token.
- In Tailwind className strings: \`[#HEX]\` → token name (no brackets).
  e.g. \`gf-text-[#908AAD]\` → \`gf-text-s-text-secondary\`
- In SVG presentation attributes (\`stroke="..."\`, \`fill="..."\`):
  Replace with Tailwind stroke/fill utility + \`currentColor\`.
  e.g. \`<path stroke="#908AAD">\` → \`<path className="gf-stroke-s-text-secondary" stroke="currentColor">\`
  Or: add \`className="gf-text-TOKEN"\` on the SVG parent and use \`stroke="currentColor"\` on paths.
- In React style objects \`{ color: "#HEX" }\`: switch to a Tailwind token class on the element.

**prefer-spacing-token** — Replace arbitrary bracketed spacing with a named token.
  e.g. \`gf-p-[16px]\` → \`gf-p-4\`

**off-scale-spacing** — Round to the nearest multiple of 4px.

**off-scale-font-size** — Use a typography token class (\`gf-text-text-h1\` … \`gf-text-text-h6\`).

**off-scale-radius** — Use \`gf-rounded-corner-inner\` (12 px), \`gf-rounded-corner-outer\` (16 px), \`gf-rounded-corner-full\` (999 px).

**off-scale-font-weight** — Use a Haffer weight: \`gf-font-[430]\`, \`gf-font-[570]\`, \`gf-font-[670]\`, \`gf-font-[790]\`.

## Instructions

1. Read \`${relFile}\`.
2. Fix ONLY the violations listed above — change nothing else.
3. Write the corrected file.
4. Run \`yarn tsc --noEmit\`.
5. Print a one-line summary: "Fixed: <what changed>"`;

      const result = runClaude({ kind: "fix", promptPath: null, inlinePrompt });
      sendJson(res, result.ok ? 202 : 409, { ...result, component: componentName, count: violations.length });
    });
  }

  if (req.method === "POST" && req.url === "/api/adhoc/flag") {
    return readJson(req, res, (body) => {
      const { storyId, note } = body || {};
      if (!storyId) return sendJson(res, 400, { ok: false, error: "storyId required" });
      try {
        const s = addAdhocTag(REPO_ROOT, storyId, note || "");
        sendJson(res, 200, { ok: true, story: s });
      } catch (e) { sendJson(res, 404, { ok: false, error: e.message }); }
    });
  }

  if (req.method === "POST" && req.url === "/api/adhoc/unflag") {
    return readJson(req, res, (body) => {
      const { storyId } = body || {};
      if (!storyId) return sendJson(res, 400, { ok: false, error: "storyId required" });
      try {
        const s = removeAdhocTag(REPO_ROOT, storyId);
        sendJson(res, 200, { ok: true, story: s });
      } catch (e) { sendJson(res, 404, { ok: false, error: e.message }); }
    });
  }

  if (req.method === "POST" && req.url === "/api/adhoc/note") {
    return readJson(req, res, (body) => {
      const { storyId, note } = body || {};
      if (!storyId) return sendJson(res, 400, { ok: false, error: "storyId required" });
      try {
        const s = setAdhocNote(REPO_ROOT, storyId, note || "");
        sendJson(res, 200, { ok: true, story: s });
      } catch (e) { sendJson(res, 400, { ok: false, error: e.message }); }
    });
  }

  // ---------- ADHOC: push (storybook → paper ADHOC page) ----------
  if (req.method === "POST" && req.url === "/api/adhoc/push") {
    return readJson(req, res, (body) => {
      const ids = Array.isArray(body?.storyIds) ? body.storyIds : null;
      const pool = ids
        ? ids.map((id) => findStoryById(REPO_ROOT, id)).filter(Boolean)
        : listAdhocStories(REPO_ROOT);
      if (pool.length === 0) {
        return sendJson(res, 400, { ok: false, error: "no flagged stories to push" });
      }
      const context = buildPushContext(pool);
      const result = runClaude({
        kind: "push",
        promptPath: PUSH_PROMPT_PATH,
        contextPrompt: context,
      });
      sendJson(res, result.ok ? 202 : 409, { ...result, count: pool.length });
    });
  }

  // ---------- ADHOC: pull (paper ADHOC page → storybook) ----------
  if (req.method === "POST" && req.url === "/api/adhoc/pull") {
    return readJson(req, res, (body) => {
      const ids = Array.isArray(body?.storyIds) ? body.storyIds : null;
      const pool = ids
        ? ids.map((id) => findStoryById(REPO_ROOT, id)).filter(Boolean)
        : listAdhocStories(REPO_ROOT);
      const context = buildPullContext(pool);
      const result = runClaude({
        kind: "pull",
        promptPath: PULL_PROMPT_PATH,
        contextPrompt: context,
      });
      sendJson(res, result.ok ? 202 : 409, { ...result, count: pool.length });
    });
  }

  // ---------- ADHOC: git helpers ----------
  if (req.url === "/api/adhoc/git-status") {
    return sendJson(res, 200, gitStatusSummary());
  }

  if (req.method === "POST" && req.url === "/api/adhoc/commit") {
    return readJson(req, res, (body) => {
      const message = (body && body.message && String(body.message).trim()) || "";
      const paths = Array.isArray(body?.paths) ? body.paths : null;
      if (!message) return sendJson(res, 400, { ok: false, error: "commit message required" });
      try {
        if (paths && paths.length) execFileSync("git", ["add", "--", ...paths], { cwd: REPO_ROOT });
        else execFileSync("git", ["add", "-A"], { cwd: REPO_ROOT });
        const staged = execFileSync("git", ["diff", "--cached", "--name-only"], { cwd: REPO_ROOT }).toString().trim();
        if (!staged) return sendJson(res, 400, { ok: false, error: "nothing to commit" });
        execFileSync("git", ["commit", "-m", message], { cwd: REPO_ROOT });
        const sha = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: REPO_ROOT }).toString().trim();
        sendJson(res, 200, { ok: true, sha, files: staged.split("\n") });
      } catch (e) {
        const stderr = e.stderr ? e.stderr.toString() : "";
        sendJson(res, 500, { ok: false, error: (stderr || e.message).slice(0, 2000) });
      }
    });
  }

  res.writeHead(404, corsHeaders);
  res.end("not found");
});

// ---------- push / pull context builders ----------

// Run the semantic linter, then for every component with violations, auto-tag
// all its stories with { source: "lint", severity: "danger", note: <reason> }.
// If a user has already manually flagged a story (source !== "lint"), we leave
// it alone so we don't clobber their note. If a story was previously auto-lint
// flagged but the component is now clean, we clear the auto-flag.
function autoFlagFromLint() {
  const byComponent = lintAll(REPO_ROOT);
  const stories = listStories(REPO_ROOT);
  const flagged = [];
  const cleared = [];

  // 1. Auto-flag stories whose component still violates.
  for (const [component, violations] of Object.entries(byComponent)) {
    const maxSeverity = violations.some((v) => v.severity === "danger") ? "danger" : "warn";
    const note = summariseViolations(violations);
    for (const s of stories.filter((x) => x.component === component)) {
      if (s.isAdhoc && s.source !== "lint") continue; // user-owned, don't touch
      const applied = addAdhocTag(REPO_ROOT, s.id, note, { severity: maxSeverity, source: "lint" });
      flagged.push({ id: applied.id, note, severity: maxSeverity });
    }
  }

  // 2. Clear auto-flags on stories whose component is now clean.
  const dirtyComponents = new Set(Object.keys(byComponent));
  for (const s of stories) {
    if (!s.isAdhoc) continue;
    if (s.source !== "lint") continue;
    if (dirtyComponents.has(s.component)) continue;
    removeAdhocTag(REPO_ROOT, s.id);
    cleared.push(s.id);
  }

  return {
    componentCount: Object.keys(byComponent).length,
    flagged,
    cleared,
    byComponent,
  };
}

function buildPushContext(stories) {
  const byComponent = lintAll(REPO_ROOT);
  const rows = stories.map((s) => ({
    id: s.id,
    title: s.title,
    component: s.component,
    storyExport: s.storyExport,
    artboardName: `ADHOC / ${s.component} / ${s.storyExport}`,
    file: s.file,
    note: s.note || "",
    severity: s.severity || "",
    source: s.source || "",
    violations: s.source === "lint" ? (byComponent[s.component] || []) : [],
  }));
  return [
    `Targets:`,
    ``,
    "```json",
    JSON.stringify(rows, null, 2),
    "```",
    ``,
    `The target Paper page is **"ADHOC"** (not the Storybook page). Each artboard name above`,
    `is the exact string to use. If an artboard with that name already exists, REPLACE its`,
    `contents; otherwise create a new one.`,
  ].join("\n");
}

function buildPullContext(stories) {
  const rows = stories.map((s) => ({
    id: s.id,
    component: s.component,
    storyExport: s.storyExport,
    expectedArtboardName: `ADHOC / ${s.component} / ${s.storyExport}`,
    file: s.file,
    note: s.note || "",
  }));
  return [
    `Flagged stories (target the matching artboards on Paper's "ADHOC" page):`,
    ``,
    "```json",
    JSON.stringify(rows, null, 2),
    "```",
    ``,
    `If ${rows.length === 0 ? "no stories are listed, pull every artboard on the ADHOC page that you can map back to an existing story." : "an artboard does not exist on the ADHOC page, skip that story and report it as missing."}`,
  ].join("\n");
}

server.listen(PORT, () => {
  console.log(`[sync-server] listening on http://localhost:${PORT}`);
  console.log(`[sync-server] repo: ${REPO_ROOT}`);
  console.log(`[sync-server] sync prompt : ${SYNC_PROMPT_PATH} (${existsSync(SYNC_PROMPT_PATH) ? "ok" : "MISSING"})`);
  console.log(`[sync-server] push prompt : ${PUSH_PROMPT_PATH} (${existsSync(PUSH_PROMPT_PATH) ? "ok" : "MISSING"})`);
  console.log(`[sync-server] pull prompt : ${PULL_PROMPT_PATH} (${existsSync(PULL_PROMPT_PATH) ? "ok" : "MISSING"})`);
  console.log(`[sync-server] timeout: ${TIMEOUT_MS / 1000}s`);
});
