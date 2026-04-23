import React, { useEffect, useRef, useSyncExternalStore } from "react";
import { addons, types } from "@storybook/manager-api";
import { AddonPanel, Button, IconButton } from "@storybook/components";

const ADDON_ID = "garden/paper-sync";
const TOOL_ID = `${ADDON_ID}/tool`;
const PANEL_ID = `${ADDON_ID}/panel`;
const SERVER =
  (typeof window !== "undefined" && (window as any).__SYNC_SERVER__) ||
  "http://localhost:6007";

type Event = { type: string; line?: string; message?: string; exitCode?: number; at?: number };

// ---------- shared store (single source of truth across tool + panel) ----------
type State = { running: boolean; lines: string[]; lastExit: number | null; serverUp: boolean };
const initial: State = { running: false, lines: [], lastExit: null, serverUp: false };
let state: State = initial;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const set = (patch: Partial<State>) => { state = { ...state, ...patch }; emit(); };
const append = (line: string) => set({ lines: [...state.lines, line] });
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
const getSnapshot = () => state;

function connect() {
  const es = new EventSource(`${SERVER}/api/sync/events`);
  es.onopen = () => set({ serverUp: true });
  es.onerror = () => set({ serverUp: false });
  es.onmessage = (e) => {
    const evt: Event = JSON.parse(e.data);
    if (evt.type === "start") set({ running: true, lines: [`▶ sync started at ${new Date(evt.at ?? Date.now()).toLocaleTimeString()}`], lastExit: null });
    else if (evt.type === "done") {
      set({ running: false, lastExit: evt.exitCode ?? null });
      append(`■ sync exited with code ${evt.exitCode}`);
    }
    else if (evt.type === "error") append(`⚠ ${evt.message}`);
    else if (evt.line) append(evt.line);
  };
  fetch(`${SERVER}/api/sync/status`).then(r => r.json()).then(s => set({ running: !!s.running, serverUp: true })).catch(() => set({ serverUp: false }));
}
if (typeof window !== "undefined") connect();

async function startSync() {
  try {
    const r = await fetch(`${SERVER}/api/sync/start`, { method: "POST" });
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      const msg = `could not start sync: ${j.reason || r.statusText}`;
      append(`⚠ ${msg}`);
      notify("Sync failed to start", msg);
    }
  } catch {
    const msg = `sync server unreachable at ${SERVER} — run \`yarn sync:server\` (or \`yarn dev:sync\`)`;
    append(`⚠ ${msg}`);
    notify("Sync server unreachable", msg);
  }
}

async function startPrune() {
  try {
    const r = await fetch(`${SERVER}/api/sync/prune`, { method: "POST" });
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      const msg = `could not start prune: ${j.reason || r.statusText}`;
      append(`⚠ ${msg}`);
      notify("Prune failed to start", msg);
    }
  } catch {
    const msg = `sync server unreachable at ${SERVER}`;
    append(`⚠ ${msg}`);
    notify("Sync server unreachable", msg);
  }
}

function notify(title: string, body: string) {
  try {
    addons.getChannel().emit("NOTIFY_REQUEST", {
      id: `${ADDON_ID}-${Date.now()}`, content: { headline: title, subHeadline: body }, duration: 8000, icon: { name: "alert" },
    });
  } catch { /* ignore */ }
}

function openPanel() {
  try { addons.getChannel().emit("STORYBOOK/PANEL_SHOW", PANEL_ID); } catch { /* ignore */ }
}

// ---------- UI ----------
function SyncTool() {
  const s = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return (
    <IconButton
      key={TOOL_ID}
      title={s.running ? "Syncing from Paper…" : !s.serverUp ? "Sync server offline — start yarn dev:sync" : "Sync components from Paper"}
      onClick={() => { openPanel(); if (!s.running) startSync(); }}
      active={s.running}
    >
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 600, color: s.running ? "#908AAD" : !s.serverUp ? "#FF005C" : "#FC79C1" }}>
        <span style={{
          width: 8, height: 8, borderRadius: 999,
          background: s.running ? "#FC79C1" : !s.serverUp ? "#FF005C" : "#FFC4E4",
          animation: s.running ? "gf-pulse 1.2s ease-in-out infinite" : "none",
        }} />
        {s.running ? "Syncing…" : !s.serverUp ? "Sync offline" : "Sync from Paper"}
      </span>
      <style>{`@keyframes gf-pulse { 0%,100% { transform: scale(1); opacity: 1 } 50% { transform: scale(1.4); opacity: .5 } }`}</style>
    </IconButton>
  );
}

function SyncPanel() {
  const s = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const logRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = React.useState<"log" | "history">("log");
  const [history, setHistory] = React.useState<string>("loading…");
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [s.lines]);
  useEffect(() => {
    if (tab !== "history") return;
    fetch(`${SERVER}/api/sync/history`).then(r => r.text()).then(setHistory).catch(() => setHistory("(could not load history — server offline)"));
  }, [tab, s.running]);

  return (
    <div style={{ padding: 16, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
        <Button variant="solid" disabled={s.running} onClick={() => { openPanel(); startSync(); }}>
          {s.running ? "Syncing…" : "Sync from Paper"}
        </Button>
        <Button variant="outline" disabled={s.running} onClick={() => { openPanel(); startPrune(); }}>
          {s.running ? "Running…" : "Prune only"}
        </Button>
        <div style={{ display: "flex", gap: 4, marginLeft: 12 }}>
          <button onClick={() => setTab("log")} style={tabStyle(tab === "log")}>Live log</button>
          <button onClick={() => setTab("history")} style={tabStyle(tab === "history")}>History</button>
        </div>
        <span style={{ color: s.serverUp ? "#908AAD" : "#FF005C", marginLeft: "auto" }}>
          server: {SERVER} · {s.serverUp ? "connected" : "offline"}
          {s.lastExit !== null && !s.running && ` · last exit ${s.lastExit}`}
        </span>
      </div>
      {tab === "log" ? (
        <div ref={logRef} style={{
          height: 420, overflow: "auto", padding: 12, background: "#0e0b1f", color: "#e4ebf2",
          borderRadius: 8, whiteSpace: "pre-wrap", wordBreak: "break-word",
        }}>
          {s.lines.length === 0
            ? (s.serverUp
              ? "idle — click Sync from Paper to pull the latest designs from the Logical ink file"
              : `sync server offline at ${SERVER}\nrun \`yarn dev:sync\` (or \`yarn sync:server\`) in another terminal`)
            : s.lines.join("\n")}
        </div>
      ) : (
        <div style={{
          height: 420, overflow: "auto", padding: 16, background: "#fff", color: "#2a2150",
          border: "1px solid #e4ebf2", borderRadius: 8, whiteSpace: "pre-wrap", wordBreak: "break-word",
          fontFamily: "ui-sans-serif, system-ui, sans-serif", fontSize: 13, lineHeight: 1.5,
        }}>
          {history}
        </div>
      )}
    </div>
  );
}

const tabStyle = (active: boolean): React.CSSProperties => ({
  padding: "4px 10px", borderRadius: 6, border: "1px solid transparent", cursor: "pointer",
  background: active ? "#FC79C1" : "transparent", color: active ? "#fff" : "#473C75",
  fontWeight: 600, fontSize: 12,
});

addons.register(ADDON_ID, () => {
  addons.add(TOOL_ID, {
    type: types.TOOL,
    title: "Sync from Paper",
    match: ({ viewMode }) => !!viewMode && ["story", "docs"].includes(viewMode),
    render: () => <SyncTool />,
  });
  addons.add(PANEL_ID, {
    type: types.PANEL,
    title: "Paper Sync",
    match: ({ viewMode }) => viewMode === "story",
    render: ({ active }) => <AddonPanel active={!!active}><SyncPanel /></AddonPanel>,
  });
});
