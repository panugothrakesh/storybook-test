import React, { useEffect, useMemo, useState, useCallback } from "react";
import { addons, types, useStorybookApi } from "@storybook/manager-api";
import { AddonPanel, IconButton, Button } from "@storybook/components";
import { useTheme } from "@storybook/theming";

const ADDON_ID = "garden/adhoc";
const TOOL_ID = `${ADDON_ID}/tool`;
const PANEL_ID = `${ADDON_ID}/panel`;
const SERVER =
  (typeof window !== "undefined" && (window as any).__SYNC_SERVER__) ||
  "http://localhost:6007";

type Status = "UNVERIFIED" | "CHANGE_REQUESTED" | "VERIFIED" | "IGNORED";
type Entry = {
  component: string;
  variantSig: string;
  variantArgs: Record<string, string>;
  status: Status;
  description: string;
  flaggedAt: string;
  flaggedBy: "sync" | "user" | string;
  history: { at: string; action: string; by: string; note?: string }[];
};
type ComponentInfo = {
  component: string;
  file: string;
  dims: Record<string, string[]>;
  variants: { args: Record<string, string>; sig: string }[];
};
type GitStatus = { branch: string | null; clean: boolean; files: string[] };

async function apiCall<T>(path: string, opts: RequestInit = {}): Promise<T> {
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

function AdhocTool() {
  const api = useStorybookApi();
  const [open, setOpen] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const load = () =>
      apiCall<{ entries: Entry[] }>("/api/adhoc/entries")
        .then((j) => {
          if (cancelled) return;
          setOpen(j.entries.filter((e) => e.status === "UNVERIFIED" || e.status === "CHANGE_REQUESTED").length);
        })
        .catch(() => {});
    load();
    const id = setInterval(load, 5000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);
  const openPanel = () => {
    try {
      api.setSelectedPanel(PANEL_ID);
      api.togglePanel(true);
    } catch {
      /* ignore */
    }
  };
  return (
    <IconButton key={TOOL_ID} title="ADHOC triage inbox" onClick={openPanel}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 600, color: "#F59E0B" }}>
        <span style={{ width: 8, height: 8, borderRadius: 999, background: "#F59E0B" }} />
        ADHOC{open > 0 ? ` · ${open}` : ""}
      </span>
    </IconButton>
  );
}

function AdhocPanel() {
  const theme = useTheme();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [components, setComponents] = useState<ComponentInfo[]>([]);
  const [git, setGit] = useState<GitStatus>({ branch: null, clean: true, files: [] });
  const [serverUp, setServerUp] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [manual, setManual] = useState<{ component: string; variantSig: string; description: string }>({
    component: "",
    variantSig: "",
    description: "",
  });
  const [commitMsg, setCommitMsg] = useState("");

  const refresh = useCallback(async () => {
    try {
      const [e, c, g] = await Promise.all([
        apiCall<{ entries: Entry[] }>("/api/adhoc/entries"),
        apiCall<{ components: ComponentInfo[] }>("/api/adhoc/components"),
        apiCall<GitStatus>("/api/adhoc/git-status"),
      ]);
      setEntries(e.entries);
      setComponents(c.components);
      setGit(g);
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

  const inbox = useMemo(
    () => entries.filter((e) => e.status === "UNVERIFIED" || e.status === "CHANGE_REQUESTED"),
    [entries]
  );
  const verified = useMemo(() => entries.filter((e) => e.status === "VERIFIED").length, [entries]);
  const ignored = useMemo(() => entries.filter((e) => e.status === "IGNORED").length, [entries]);

  const keyOf = (e: Entry | { component: string; variantSig: string }) => `${e.component}::${e.variantSig}`;

  const act = async (label: string, fn: () => Promise<void>) => {
    setBusy(label);
    try {
      await fn();
    } catch (e: any) {
      notify("Action failed", e.message, "alert");
    } finally {
      setBusy(null);
    }
  };

  const approve = (e: Entry) =>
    act(`approve:${keyOf(e)}`, async () => {
      await apiCall("/api/adhoc/approve", {
        method: "POST",
        body: JSON.stringify({ component: e.component, variantSig: e.variantSig }),
      });
      notify("Verified", `${e.component} · ${e.variantSig}`);
      refresh();
    });

  const ignore = (e: Entry) =>
    act(`ignore:${keyOf(e)}`, async () => {
      await apiCall("/api/adhoc/ignore", {
        method: "POST",
        body: JSON.stringify({ component: e.component, variantSig: e.variantSig }),
      });
      refresh();
    });

  const requestChange = (e: Entry) => {
    const description = (drafts[keyOf(e)] ?? e.description).trim();
    if (!description) {
      notify("Need a description", "Describe the change before requesting.", "alert");
      return;
    }
    act(`req:${keyOf(e)}`, async () => {
      await apiCall("/api/adhoc/request-change", {
        method: "POST",
        body: JSON.stringify({ component: e.component, variantSig: e.variantSig, description }),
      });
      notify("Change requested", "Claude is updating code + Paper…");
      setDrafts((d) => {
        const n = { ...d };
        delete n[keyOf(e)];
        return n;
      });
      refresh();
    });
  };

  const flagManual = () =>
    act("manual-flag", async () => {
      if (!manual.component || !manual.variantSig) {
        notify("Pick a component and variant", "", "alert");
        return;
      }
      await apiCall("/api/adhoc/flag", {
        method: "POST",
        body: JSON.stringify(manual),
      });
      setManual({ component: "", variantSig: "", description: "" });
      refresh();
    });

  const commitGroup = (component: string, paths: string[]) =>
    act(`commit:${component}`, async () => {
      const message = commitMsg.trim() || `chore(${component}): commit variant changes`;
      const r = await apiCall<{ sha: string; files: string[] }>("/api/adhoc/commit", {
        method: "POST",
        body: JSON.stringify({ message, paths }),
      });
      notify("Committed", `${r.sha} · ${r.files.length} file${r.files.length === 1 ? "" : "s"}`);
      setCommitMsg("");
      refresh();
    });

  // Group changed files by component directory for per-variant commits
  const fileGroups = useMemo(() => {
    const groups: Record<string, string[]> = { other: [] };
    for (const f of git.files) {
      const m = f.match(/^src\/components\/[^/]+\/([^/]+)/);
      if (m) {
        const comp = m[1];
        groups[comp] = groups[comp] || [];
        groups[comp].push(f);
      } else {
        groups.other.push(f);
      }
    }
    return groups;
  }, [git.files]);

  // Styles
  const sectionHeader: React.CSSProperties = {
    margin: "0 0 12px",
    fontSize: 11,
    fontWeight: 700,
    color: theme.textMutedColor,
    textTransform: "uppercase",
    letterSpacing: "0.06em",
  };
  const input: React.CSSProperties = {
    padding: "8px 10px",
    border: `1px solid ${theme.appBorderColor}`,
    borderRadius: theme.appBorderRadius,
    fontFamily: theme.typography.fonts.base,
    fontSize: 13,
    background: theme.input.background,
    color: theme.input.color,
    outline: "none",
    width: "100%",
    boxSizing: "border-box",
  };
  const card: React.CSSProperties = {
    padding: 14,
    background: theme.background.content,
    border: `1px solid ${theme.appBorderColor}`,
    borderRadius: theme.appBorderRadius,
  };
  const pill = (status: Status): React.CSSProperties => {
    const map: Record<Status, [string, string]> = {
      UNVERIFIED: ["#F59E0B22", "#F59E0B"],
      CHANGE_REQUESTED: ["#FC79C122", "#FC79C1"],
      VERIFIED: ["#1DC08922", "#1DC089"],
      IGNORED: [theme.background.hoverable || "#88888822", theme.textMutedColor],
    };
    const [bg, color] = map[status];
    return {
      padding: "2px 10px",
      borderRadius: 999,
      background: bg,
      color,
      fontSize: 10,
      fontWeight: 700,
      letterSpacing: "0.05em",
    };
  };

  const manualVariants = components.find((c) => c.component === manual.component)?.variants ?? [];

  return (
    <div
      style={{
        padding: 20,
        fontFamily: theme.typography.fonts.base,
        fontSize: 13,
        color: theme.color.defaultText,
        display: "flex",
        flexDirection: "column",
        gap: 24,
      }}
    >
      {!serverUp && (
        <div
          style={{
            padding: "10px 14px",
            background: "#FF005C22",
            border: "1px solid #FF005C",
            borderRadius: theme.appBorderRadius,
            color: theme.color.negative,
          }}
        >
          Sync server offline at <code>{SERVER}</code> — run <code>yarn dev:sync</code>
        </div>
      )}

      {/* Triage inbox */}
      <section>
        <h3 style={sectionHeader}>
          Triage inbox
          <span style={{ color: theme.textMutedColor, fontWeight: 500, marginLeft: 8 }}>
            {inbox.length} open · {verified} verified · {ignored} ignored
          </span>
        </h3>
        {inbox.length === 0 ? (
          <div style={{ color: theme.textMutedColor, fontStyle: "italic" }}>
            Nothing to triage. Sync from Paper or flag a variant manually.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {inbox.map((e) => {
              const k = keyOf(e);
              const draft = drafts[k] ?? e.description;
              return (
                <div key={k} style={card}>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 6 }}>
                    <div style={{ fontWeight: 700 }}>{e.component}</div>
                    <code style={{ fontSize: 11, color: theme.textMutedColor, fontFamily: theme.typography.fonts.mono }}>
                      {e.variantSig || "(default)"}
                    </code>
                    <span style={pill(e.status)}>{e.status}</span>
                    <span style={{ marginLeft: "auto", fontSize: 11, color: theme.textMutedColor }}>
                      from {e.flaggedBy}
                    </span>
                  </div>
                  <textarea
                    rows={2}
                    style={{ ...input, resize: "vertical", fontFamily: theme.typography.fonts.base }}
                    placeholder={e.status === "CHANGE_REQUESTED" ? "Refine the change request…" : "Describe a change to request (optional)…"}
                    value={draft}
                    onChange={(ev) => setDrafts((d) => ({ ...d, [k]: ev.target.value }))}
                  />
                  <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                    <Button
                      variant="solid"
                      disabled={busy === `approve:${k}`}
                      onClick={() => approve(e)}
                    >
                      {busy === `approve:${k}` ? "Verifying…" : "Approve"}
                    </Button>
                    <Button
                      variant="outline"
                      disabled={busy === `req:${k}` || !draft.trim()}
                      onClick={() => requestChange(e)}
                    >
                      {busy === `req:${k}` ? "Requesting…" : "Request change"}
                    </Button>
                    <Button variant="outline" disabled={busy === `ignore:${k}`} onClick={() => ignore(e)}>
                      Ignore
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Manual flag */}
      <section style={card}>
        <h3 style={sectionHeader}>Manual flag</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <select
            style={input}
            value={manual.component}
            onChange={(ev) => setManual((m) => ({ ...m, component: ev.target.value, variantSig: "" }))}
          >
            <option value="">Component…</option>
            {components.map((c) => (
              <option key={c.component} value={c.component}>
                {c.component} ({c.variants.length})
              </option>
            ))}
          </select>
          <select
            style={input}
            value={manual.variantSig}
            onChange={(ev) => setManual((m) => ({ ...m, variantSig: ev.target.value }))}
            disabled={!manual.component}
          >
            <option value="">Variant…</option>
            {manualVariants.map((v) => (
              <option key={v.sig} value={v.sig}>
                {v.sig || "(default)"}
              </option>
            ))}
          </select>
          <input
            style={{ ...input, gridColumn: "1 / -1" }}
            placeholder="Optional — describe what needs to change"
            value={manual.description}
            onChange={(ev) => setManual((m) => ({ ...m, description: ev.target.value }))}
          />
          <div style={{ gridColumn: "1 / -1" }}>
            <Button variant="solid" disabled={!serverUp || busy === "manual-flag"} onClick={flagManual}>
              {busy === "manual-flag" ? "Flagging…" : "Flag variant"}
            </Button>
          </div>
        </div>
      </section>

      {/* Per-component commit groups */}
      <section>
        <h3 style={sectionHeader}>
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
              placeholder="Commit message (default: chore(<component>): …)"
              value={commitMsg}
              onChange={(e) => setCommitMsg(e.target.value)}
            />
            {Object.entries(fileGroups)
              .filter(([, files]) => files.length > 0)
              .map(([group, files]) => (
                <div key={group} style={card}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                    <div style={{ fontWeight: 700 }}>{group === "other" ? "Other files" : group}</div>
                    <span style={{ fontSize: 11, color: theme.textMutedColor }}>{files.length} file{files.length === 1 ? "" : "s"}</span>
                    <div style={{ marginLeft: "auto" }}>
                      <Button
                        variant="outline"
                        disabled={busy === `commit:${group}`}
                        onClick={() => commitGroup(group, files)}
                      >
                        {busy === `commit:${group}` ? "Committing…" : "Commit group"}
                      </Button>
                    </div>
                  </div>
                  <div
                    style={{
                      maxHeight: 100,
                      overflow: "auto",
                      padding: 8,
                      background: theme.background.app,
                      border: `1px solid ${theme.appBorderColor}`,
                      borderRadius: theme.appBorderRadius,
                      fontFamily: theme.typography.fonts.mono,
                      fontSize: 11,
                      color: theme.textMutedColor,
                      lineHeight: 1.6,
                    }}
                  >
                    {files.map((f) => (
                      <div key={f}>{f}</div>
                    ))}
                  </div>
                </div>
              ))}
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
