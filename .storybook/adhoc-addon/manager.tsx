import React, { useCallback, useEffect, useMemo, useState } from "react";
import { addons, types, useStorybookApi } from "@storybook/manager-api";
import { AddonPanel, Button, IconButton } from "@storybook/components";
import { useTheme } from "@storybook/theming";

const ADDON_ID = "garden/adhoc";
const TOOL_ID = `${ADDON_ID}/tool`;
const PANEL_ID = `${ADDON_ID}/panel`;
const SERVER =
  (typeof window !== "undefined" && (window as any).__SYNC_SERVER__) ||
  "http://localhost:6007";

type Story = {
  id: string;
  title: string;
  component: string;
  storyExport: string;
  tags: string[];
  note: string;
  severity?: "" | "warn" | "danger";
  source?: "" | "user" | "lint";
  file: string;
  isAdhoc: boolean;
};

type GitStatus = { branch: string | null; clean: boolean; files: string[] };

type Violation = {
  file: string;
  line: number;
  rule: string;
  severity: "danger" | "warn";
  message: string;
  actual?: string;
  expected?: string;
};
type LintReport = { byComponent: Record<string, { count: number; top: Violation; all: Violation[] }> };

async function api<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const res = await fetch(`${SERVER}${path}`, {
    ...opts,
    headers: { "content-type": "application/json", ...(opts.headers || {}) },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((json as any)?.error || res.statusText);
  return json as T;
}

function notify(title: string, body: string, icon: "check" | "alert" = "check") {
  try {
    addons.getChannel().emit("NOTIFY_REQUEST", {
      id: `${ADDON_ID}-${Date.now()}`,
      content: { headline: title, subHeadline: body },
      duration: 6000,
      icon: { name: icon },
    });
  } catch {
    /* ignore */
  }
}

function openPanel() {
  try {
    addons.getChannel().emit("STORYBOOK/PANEL_SHOW", PANEL_ID);
  } catch {
    /* ignore */
  }
}

// ---------- tool (count + jump to panel) ----------

function AdhocTool() {
  const sbApi = useStorybookApi();
  const [count, setCount] = useState(0);
  const [serverUp, setServerUp] = useState(true);

  const [danger, setDanger] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const load = () =>
      api<{ stories: Story[] }>("/api/adhoc/stories")
        .then((j) => {
          if (cancelled) return;
          setServerUp(true);
          const flagged = j.stories.filter((s) => s.isAdhoc);
          setCount(flagged.length);
          setDanger(flagged.filter((s) => s.severity === "danger").length);
        })
        .catch(() => !cancelled && setServerUp(false));
    load();
    const id = setInterval(load, 5000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  const colour = !serverUp ? "#FF005C" : danger > 0 ? "#FF005C" : "#F59E0B";
  return (
    <IconButton
      key={TOOL_ID}
      title={
        !serverUp
          ? "Sync server offline"
          : danger > 0
          ? `${danger} danger · ${count - danger} other flagged`
          : `${count} ADHOC ${count === 1 ? "story" : "stories"}`
      }
      onClick={() => {
        try { sbApi.togglePanel(true); sbApi.setSelectedPanel(PANEL_ID); } catch { /* ignore */ }
        openPanel();
      }}
    >
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 600, color: colour }}>
        <span style={{ width: 8, height: 8, borderRadius: 999, background: colour }} />
        ADHOC{count > 0 ? ` · ${count}${danger > 0 ? ` (${danger} danger)` : ""}` : ""}
      </span>
    </IconButton>
  );
}

// ---------- panel ----------

function AdhocPanel() {
  const theme = useTheme();
  const sbApi = useStorybookApi();
  const [stories, setStories] = useState<Story[]>([]);
  const [lint, setLint] = useState<LintReport["byComponent"]>({});
  const [git, setGit] = useState<GitStatus>({ branch: null, clean: true, files: [] });
  const [serverUp, setServerUp] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [flagNote, setFlagNote] = useState("");
  const [commitMsg, setCommitMsg] = useState("");

  const refresh = useCallback(async () => {
    try {
      const [s, g, l] = await Promise.all([
        api<{ stories: Story[] }>("/api/adhoc/stories"),
        api<GitStatus>("/api/adhoc/git-status"),
        api<LintReport>("/api/adhoc/lint"),
      ]);
      setStories(s.stories);
      setGit(g);
      setLint(l.byComponent);
      setServerUp(true);
    } catch {
      setServerUp(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 5000);
    return () => clearInterval(id);
  }, [refresh]);

  const currentStoryId = (() => {
    try {
      const d = sbApi.getCurrentStoryData();
      return d && d.type === "story" ? d.id : null;
    } catch {
      return null;
    }
  })();
  const currentStory = useMemo(
    () => (currentStoryId ? stories.find((s) => s.id === currentStoryId) || null : null),
    [currentStoryId, stories]
  );

  const adhoc = useMemo(() => stories.filter((s) => s.isAdhoc), [stories]);
  // User-flagged stories only (lint flags are code issues, not design issues)
  const designFlagged = useMemo(() => adhoc.filter((s) => s.source !== "lint"), [adhoc]);
  const verifiedCount = stories.length - adhoc.length;

  const run = async (label: string, fn: () => Promise<void>) => {
    setBusy(label);
    try { await fn(); }
    catch (e: any) { notify("Action failed", e.message || String(e), "alert"); }
    finally { setBusy(null); }
  };

  const flag = (storyId: string, note: string) =>
    run(`flag:${storyId}`, async () => {
      await api("/api/adhoc/flag", { method: "POST", body: JSON.stringify({ storyId, note }) });
      notify("Flagged", storyId);
      setFlagNote("");
      refresh();
    });

  const unflag = (storyId: string) =>
    run(`unflag:${storyId}`, async () => {
      await api("/api/adhoc/unflag", { method: "POST", body: JSON.stringify({ storyId }) });
      notify("Approved (untagged)", storyId);
      refresh();
    });

  const saveNote = (storyId: string) =>
    run(`note:${storyId}`, async () => {
      const note = noteDrafts[storyId] ?? "";
      await api("/api/adhoc/note", { method: "POST", body: JSON.stringify({ storyId, note }) });
      setNoteDrafts((d) => { const n = { ...d }; delete n[storyId]; return n; });
      notify("Note saved", storyId);
      refresh();
    });

  const push = (storyIds: string[] | null) =>
    run(`push:${(storyIds || ["all"]).join(",")}`, async () => {
      const r = await api<{ ok: boolean; count: number; reason?: string }>("/api/adhoc/push", {
        method: "POST",
        body: JSON.stringify(storyIds ? { storyIds } : {}),
      });
      notify(r.ok ? "Pushing to Paper ADHOC page" : "Could not push", r.ok ? `${r.count} artboard${r.count === 1 ? "" : "s"}` : r.reason || "");
    });

  const pull = (storyIds: string[] | null) =>
    run(`pull:${(storyIds || ["all"]).join(",")}`, async () => {
      const r = await api<{ ok: boolean; count: number; reason?: string }>("/api/adhoc/pull", {
        method: "POST",
        body: JSON.stringify(storyIds ? { storyIds } : {}),
      });
      notify(r.ok ? "Pulling from Paper ADHOC page" : "Could not pull", r.ok ? `${r.count} artboard${r.count === 1 ? "" : "s"}` : r.reason || "");
    });

  const fixInCode = (storyId: string) =>
    run(`fix:${storyId}`, async () => {
      const r = await api<{ ok: boolean; alreadyClean?: boolean; message?: string; reason?: string; count?: number; component?: string }>(
        "/api/adhoc/lint/fix",
        { method: "POST", body: JSON.stringify({ storyId }) }
      );
      if (r.alreadyClean) {
        notify("Already clean", r.message || "No violations found", "check");
        refresh();
      } else {
        notify(
          r.ok ? `Fixing ${r.component ?? ""}…` : "Could not fix",
          r.ok ? `${r.count} violation${(r.count ?? 0) === 1 ? "" : "s"} — Claude is applying the fix` : r.reason || ""
        );
      }
    });

  const commitAll = () =>
    run("commit", async () => {
      const message = commitMsg.trim() || `chore(adhoc): sync flagged stories`;
      const r = await api<{ sha: string; files: string[] }>("/api/adhoc/commit", {
        method: "POST", body: JSON.stringify({ message }),
      });
      notify("Committed", `${r.sha} · ${r.files.length} file${r.files.length === 1 ? "" : "s"}`);
      setCommitMsg("");
      refresh();
    });

  const goto = (s: Story) => {
    try { sbApi.selectStory(s.title, s.storyExport); } catch { /* ignore */ }
  };

  // ---------- styles ----------
  const h3: React.CSSProperties = {
    margin: "0 0 12px", fontSize: 11, fontWeight: 700,
    color: theme.textMutedColor, textTransform: "uppercase", letterSpacing: "0.06em",
  };
  const input: React.CSSProperties = {
    padding: "8px 10px", border: `1px solid ${theme.appBorderColor}`, borderRadius: theme.appBorderRadius,
    fontFamily: theme.typography.fonts.base, fontSize: 13,
    background: theme.input.background, color: theme.input.color, outline: "none",
    width: "100%", boxSizing: "border-box",
  };
  const card: React.CSSProperties = {
    padding: 14, background: theme.background.content,
    border: `1px solid ${theme.appBorderColor}`, borderRadius: theme.appBorderRadius,
  };

  return (
    <div style={{
      padding: 20, fontFamily: theme.typography.fonts.base, fontSize: 13,
      color: theme.color.defaultText, display: "flex", flexDirection: "column", gap: 24,
    }}>
      {!serverUp && (
        <div style={{
          padding: "10px 14px", background: "#FF005C22", border: "1px solid #FF005C",
          borderRadius: theme.appBorderRadius, color: theme.color.negative,
        }}>
          Sync server offline at <code>{SERVER}</code> — run <code>yarn dev:sync</code>
        </div>
      )}

      {/* Flag the currently-viewed story */}
      <section>
        <h3 style={h3}>Flag current story</h3>
        {!currentStory ? (
          <div style={{ color: theme.textMutedColor, fontStyle: "italic" }}>
            Select a story on the left to flag it as ADHOC.
          </div>
        ) : currentStory.isAdhoc ? (
          <div style={card}>
            <div style={{ marginBottom: 8 }}>
              <strong>{currentStory.component}</strong>{" "}
              <code style={{ fontSize: 11, color: theme.textMutedColor }}>{currentStory.storyExport}</code>
              <span style={{ marginLeft: 8, padding: "2px 8px", borderRadius: 999, background: "#F59E0B22", color: "#F59E0B", fontSize: 10, fontWeight: 700 }}>ADHOC</span>
            </div>
            <div style={{ fontSize: 12, color: theme.textMutedColor, marginBottom: 8 }}>
              Already flagged. Find it in the queue below.
            </div>
          </div>
        ) : (
          <div style={card}>
            <div style={{ marginBottom: 8 }}>
              <strong>{currentStory.component}</strong>{" "}
              <code style={{ fontSize: 11, color: theme.textMutedColor }}>{currentStory.storyExport}</code>
            </div>
            <textarea
              rows={2}
              style={{ ...input, resize: "vertical" }}
              placeholder="Optional — describe what needs to change (note lives in parameters.adhoc.note)"
              value={flagNote}
              onChange={(e) => setFlagNote(e.target.value)}
            />
            <div style={{ marginTop: 8 }}>
              <Button
                variant="solid"
                disabled={busy === `flag:${currentStory.id}` || !serverUp}
                onClick={() => flag(currentStory.id, flagNote)}
              >
                {busy === `flag:${currentStory.id}` ? "Flagging…" : "Flag as ADHOC"}
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Queue */}
      <section>
        <h3 style={h3}>
          ADHOC queue
          <span style={{ color: theme.textMutedColor, fontWeight: 500, marginLeft: 8 }}>
            {adhoc.length} flagged · {verifiedCount} verified
          </span>
        </h3>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          <Button
            variant="solid"
            disabled={designFlagged.length === 0 || !serverUp || busy?.startsWith("push:")}
            onClick={() => push(designFlagged.map((s) => s.id))}
            title={designFlagged.length === 0 ? "No design-flagged stories to push (lint flags stay in code)" : undefined}
          >
            {busy?.startsWith("push:") ? "Pushing…" : `Push ${designFlagged.length} design → Paper`}
          </Button>
          <Button
            variant="outline"
            disabled={designFlagged.length === 0 || !serverUp || busy?.startsWith("pull:")}
            onClick={() => pull(designFlagged.map((s) => s.id))}
            title={designFlagged.length === 0 ? "No design-flagged stories to pull" : undefined}
          >
            {busy?.startsWith("pull:") ? "Pulling…" : `Pull ${designFlagged.length} ← Paper`}
          </Button>
          <Button
            variant="outline"
            disabled={!serverUp || busy === "lint"}
            onClick={() =>
              run("lint", async () => {
                const r = await api<{ flagged: any[]; cleared: string[]; componentCount: number }>(
                  "/api/adhoc/lint/run",
                  { method: "POST" }
                );
                notify(
                  r.flagged.length || r.cleared.length ? "Semantic lint" : "Semantic lint clean",
                  `${r.flagged.length} flagged · ${r.cleared.length} cleared · ${r.componentCount} components with issues`
                );
                refresh();
              })
            }
          >
            {busy === "lint" ? "Linting…" : "Run semantic lint"}
          </Button>
        </div>

        {adhoc.length === 0 ? (
          <div style={{ color: theme.textMutedColor, fontStyle: "italic" }}>
            No stories flagged. Add <code>tags: ["adhoc"]</code> to a story or use the button above.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {adhoc.map((s) => {
              const draft = noteDrafts[s.id] ?? s.note;
              const noteChanged = draft !== s.note;
              const isDanger = s.severity === "danger";
              const isLint = s.source === "lint";
              const badgeColor = isDanger ? "#FF005C" : "#F59E0B";
              const cardStyle: React.CSSProperties = isDanger
                ? { ...card, borderColor: "#FF005C", borderWidth: 2, background: "#FF005C08" }
                : card;
              return (
                <div key={s.id} style={cardStyle}>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 6, flexWrap: "wrap" }}>
                    <strong>{s.component}</strong>
                    <code style={{ fontSize: 11, color: theme.textMutedColor, fontFamily: theme.typography.fonts.mono }}>
                      {s.storyExport}
                    </code>
                    <span style={{ padding: "2px 8px", borderRadius: 999, background: `${badgeColor}22`, color: badgeColor, fontSize: 10, fontWeight: 700 }}>
                      {isDanger ? "DANGER" : "ADHOC"}
                    </span>
                    {isLint && (
                      <span style={{ padding: "2px 8px", borderRadius: 999, background: "#473C7522", color: "#473C75", fontSize: 10, fontWeight: 700 }}>
                        AUTO-LINT
                      </span>
                    )}
                    <code style={{ marginLeft: "auto", fontSize: 10, color: theme.textMutedColor, fontFamily: theme.typography.fonts.mono }}>
                      {s.file}
                    </code>
                  </div>
                  {isLint && (
                    <div style={{
                      padding: "10px 12px", marginBottom: 10,
                      background: `${badgeColor}10`, border: `1px solid ${badgeColor}`,
                      borderRadius: theme.appBorderRadius,
                      fontSize: 12, lineHeight: 1.5,
                    }}>
                      <div style={{ color: badgeColor, fontWeight: 700, marginBottom: 6 }}>
                        Why flagged — {lint[s.component]?.count ?? 0} violation{(lint[s.component]?.count ?? 0) === 1 ? "" : "s"} in {s.component}.tsx
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        {(lint[s.component]?.all ?? []).map((v, i) => (
                          <div key={i} style={{
                            display: "grid", gridTemplateColumns: "76px 1fr auto",
                            gap: 8, alignItems: "baseline",
                            fontSize: 11, color: theme.color.defaultText,
                          }}>
                            <span style={{
                              padding: "1px 6px", borderRadius: 4,
                              background: v.severity === "danger" ? "#FF005C22" : "#F59E0B22",
                              color: v.severity === "danger" ? "#FF005C" : "#F59E0B",
                              fontWeight: 700, fontSize: 9, letterSpacing: "0.04em",
                              justifySelf: "start",
                            }}>
                              {v.severity.toUpperCase()}
                            </span>
                            <div>
                              <code style={{ fontSize: 10, color: theme.textMutedColor }}>
                                {v.rule}
                              </code>
                              <div>{v.message}</div>
                              {(v.actual || v.expected) && (
                                <div style={{ fontSize: 10, color: theme.textMutedColor, marginTop: 2 }}>
                                  {v.actual && <>actual: <code>{v.actual}</code></>}
                                  {v.actual && v.expected && " · "}
                                  {v.expected && <>expected: <code>{v.expected}</code></>}
                                </div>
                              )}
                            </div>
                            <code style={{ fontSize: 10, color: theme.textMutedColor, whiteSpace: "nowrap" }}>
                              {v.file.split("/").pop()}:{v.line}
                            </code>
                          </div>
                        ))}
                      </div>
                      <div style={{
                        display: "flex", alignItems: "center", gap: 10,
                        marginTop: 10, paddingTop: 8, borderTop: `1px solid ${theme.appBorderColor}`,
                      }}>
                        <span style={{ fontSize: 10, color: theme.textMutedColor, flex: 1 }}>
                          This is a code-level issue — use <strong>Fix in code</strong> to apply the fix automatically,
                          or edit <code>{s.file.replace(".stories.tsx", ".tsx")}</code> manually.
                          Clears automatically after fix.
                        </span>
                        <Button
                          variant="solid"
                          disabled={!serverUp || busy === `fix:${s.id}`}
                          onClick={() => fixInCode(s.id)}
                        >
                          {busy === `fix:${s.id}` ? "Starting…" : "Fix in code"}
                        </Button>
                      </div>
                    </div>
                  )}
                  {!isLint && (
                    <textarea
                      rows={2}
                      style={{ ...input, resize: "vertical" }}
                      placeholder="Note (parameters.adhoc.note) — describe what changed or what to change"
                      value={draft}
                      onChange={(e) => setNoteDrafts((d) => ({ ...d, [s.id]: e.target.value }))}
                    />
                  )}
                  <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                    <Button variant="solid" disabled={busy === `unflag:${s.id}`} onClick={() => unflag(s.id)}>
                      {busy === `unflag:${s.id}` ? "Approving…" : isLint ? "Dismiss flag" : "Approve (unflag)"}
                    </Button>
                    {!isLint && (
                      <>
                        <Button variant="outline" disabled={!noteChanged || busy === `note:${s.id}`} onClick={() => saveNote(s.id)}>
                          {busy === `note:${s.id}` ? "Saving…" : "Save note"}
                        </Button>
                        <Button variant="outline" disabled={busy?.startsWith("push:")} onClick={() => push([s.id])}>
                          Push to Paper
                        </Button>
                        <Button variant="outline" disabled={busy?.startsWith("pull:")} onClick={() => pull([s.id])}>
                          Pull from Paper
                        </Button>
                      </>
                    )}
                    <Button variant="outline" onClick={() => goto(s)}>Open story</Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Commit */}
      <section>
        <h3 style={h3}>
          Commit changes
          <span style={{ color: theme.textMutedColor, fontWeight: 500, marginLeft: 8 }}>
            {git.branch ? `${git.branch} · ` : ""}
            {git.clean ? "clean" : `${git.files.length} file${git.files.length === 1 ? "" : "s"} changed`}
          </span>
        </h3>
        {git.clean ? (
          <div style={{ color: theme.textMutedColor, fontStyle: "italic" }}>Working tree is clean.</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input
              style={input}
              placeholder="Commit message (default: chore(adhoc): sync flagged stories)"
              value={commitMsg}
              onChange={(e) => setCommitMsg(e.target.value)}
            />
            <div
              style={{
                maxHeight: 120, overflow: "auto", padding: 8,
                background: theme.background.app,
                border: `1px solid ${theme.appBorderColor}`,
                borderRadius: theme.appBorderRadius,
                fontFamily: theme.typography.fonts.mono, fontSize: 11,
                color: theme.textMutedColor, lineHeight: 1.6,
              }}
            >
              {git.files.map((f) => <div key={f}>{f}</div>)}
            </div>
            <div>
              <Button variant="solid" disabled={busy === "commit"} onClick={commitAll}>
                {busy === "commit" ? "Committing…" : "Commit all"}
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

addons.register(ADDON_ID, () => {
  addons.add(TOOL_ID, {
    type: types.TOOL,
    title: "ADHOC triage",
    match: ({ viewMode }) => !!viewMode && ["story", "docs"].includes(viewMode),
    render: () => <AdhocTool />,
  });
  addons.add(PANEL_ID, {
    type: types.PANEL,
    title: "ADHOC",
    match: ({ viewMode }) => viewMode === "story",
    render: ({ active }) => (
      <AddonPanel active={!!active}>
        <AdhocPanel />
      </AddonPanel>
    ),
  });
});
