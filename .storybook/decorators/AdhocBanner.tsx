import React, { useEffect, useState } from "react";
import type { Decorator } from "@storybook/react";

const SERVER =
  (typeof window !== "undefined" && (window as any).__SYNC_SERVER__) ||
  "http://localhost:6007";

type Status = "UNVERIFIED" | "CHANGE_REQUESTED" | "VERIFIED" | "IGNORED";
type Entry = {
  component: string;
  variantSig: string;
  status: Status;
  description: string;
};

let cached: Entry[] = [];
let inflight: Promise<void> | null = null;
const subs = new Set<() => void>();

function refresh() {
  if (inflight) return inflight;
  inflight = fetch(`${SERVER}/api/adhoc/entries`)
    .then((r) => r.json())
    .then((j) => {
      cached = j.entries || [];
      subs.forEach((s) => s());
    })
    .catch(() => {})
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

if (typeof window !== "undefined") {
  refresh();
  setInterval(refresh, 10000);
}

function signature(args: Record<string, unknown>): string {
  return Object.keys(args)
    .filter((k) => typeof args[k] === "string" || typeof args[k] === "boolean" || typeof args[k] === "number")
    .sort()
    .map((k) => `${k}=${String(args[k])}`)
    .join(",");
}

export const withAdhocBanner: Decorator = (Story, context) => {
  const [, force] = useState(0);
  useEffect(() => {
    const cb = () => force((n) => n + 1);
    subs.add(cb);
    return () => {
      subs.delete(cb);
    };
  }, []);

  const title = context?.title ?? "";
  const component = title.split("/").pop() || "";
  const sig = signature(context.args || {});
  const entry = cached.find((e) => e.component === component && e.variantSig === sig);

  if (!entry || entry.status === "VERIFIED" || entry.status === "IGNORED") {
    return <Story />;
  }

  const label = entry.status === "CHANGE_REQUESTED" ? "Change requested" : "Unverified";
  const color = entry.status === "CHANGE_REQUESTED" ? "#FC79C1" : "#F59E0B";

  return (
    <div>
      <div
        style={{
          background: `${color}22`,
          border: `1.5px solid ${color}`,
          borderRadius: 6,
          padding: "10px 16px",
          marginBottom: 20,
          fontFamily: "ui-monospace, Menlo, monospace",
          fontSize: 12,
          lineHeight: 1.6,
          color: "#473C75",
        }}
      >
        <strong>⚠ {label} — {component}</strong>
        <div style={{ fontSize: 11, opacity: 0.8 }}>
          <code>{entry.variantSig || "(default)"}</code>
          {entry.description ? ` · ${entry.description}` : ""}
        </div>
      </div>
      <Story />
    </div>
  );
};
