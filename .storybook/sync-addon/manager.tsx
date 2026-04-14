import React, { useEffect, useRef, useState } from "react";
import { addons, types } from "@storybook/manager-api";
import { AddonPanel, Button, IconButton } from "@storybook/components";

const ADDON_ID = "garden/paper-sync";
const TOOL_ID = `${ADDON_ID}/tool`;
const PANEL_ID = `${ADDON_ID}/panel`;
const SERVER = (typeof window !== "undefined" && (window as any).__SYNC_SERVER__) || "http://localhost:6007";

type Event = { type: string; line?: string; message?: string; exitCode?: number; at?: number };

function useSyncStream() {
  const [running, setRunning] = useState(false);
  const [lines, setLines] = useState<string[]>([]);
  const [lastExit, setLastExit] = useState<number | null>(null);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const es = new EventSource(`${SERVER}/api/sync/events`);
    esRef.current = es;
    es.onmessage = (e) => {
      const evt: Event = JSON.parse(e.data);
      if (evt.type === "start") { setRunning(true); setLines([]); setLastExit(null); }
      else if (evt.type === "done") { setRunning(false); setLastExit(evt.exitCode ?? null); }
      else if (evt.type === "error") setLines((l) => [...l, `⚠ ${evt.message}`]);
      else if (evt.line) setLines((l) => [...l, evt.line!]);
    };
    es.onerror = () => { /* server may be down — addon still usable */ };
    fetch(`${SERVER}/api/sync/status`).then(r => r.json()).then(s => setRunning(!!s.running)).catch(() => {});
    return () => es.close();
  }, []);

  const start = async () => {
    try {
      const r = await fetch(`${SERVER}/api/sync/start`, { method: "POST" });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        setLines((l) => [...l, `⚠ could not start: ${j.reason || r.statusText}`]);
      }
    } catch (e: any) {
      setLines((l) => [...l, `⚠ sync server unreachable at ${SERVER} — run \`yarn sync:server\``]);
    }
  };

  return { running, lines, lastExit, start };
}

function SyncTool() {
  const { running, start } = useSyncStream();
  return (
    <IconButton
      key={TOOL_ID}
      title={running ? "Syncing from Paper…" : "Sync components from Paper"}
      onClick={() => { if (!running) start(); }}
      active={running}
    >
      <span style={{
        display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 600,
        color: running ? "#908AAD" : "#FC79C1",
      }}>
        <span style={{
          width: 8, height: 8, borderRadius: 999,
          background: running ? "#FC79C1" : "#FFC4E4",
          boxShadow: running ? "0 0 0 0 #FC79C1" : "none",
          animation: running ? "gf-pulse 1.2s ease-in-out infinite" : "none",
        }} />
        {running ? "Syncing…" : "Sync from Paper"}
      </span>
      <style>{`@keyframes gf-pulse { 0%,100% { transform: scale(1); opacity: 1 } 50% { transform: scale(1.4); opacity: .5 } }`}</style>
    </IconButton>
  );
}

function SyncPanel() {
  const { running, lines, lastExit, start } = useSyncStream();
  const logRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [lines]);
  return (
    <div style={{ padding: 16, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
        <Button variant="solid" disabled={running} onClick={start}>
          {running ? "Syncing…" : "Sync from Paper"}
        </Button>
        <span style={{ color: "#908AAD" }}>
          server: {SERVER}
          {lastExit !== null && !running && ` · last exit ${lastExit}`}
        </span>
      </div>
      <div
        ref={logRef}
        style={{
          height: 360, overflow: "auto", padding: 12, background: "#0e0b1f", color: "#e4ebf2",
          borderRadius: 8, whiteSpace: "pre-wrap", wordBreak: "break-word",
        }}
      >
        {lines.length === 0 ? "idle — click Sync from Paper to pull the latest designs" : lines.join("\n")}
      </div>
    </div>
  );
}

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
