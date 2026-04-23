// Deterministic pruning of `src/components/`:
// Paper's Storybook page is the source of truth. After each sync Claude
// emits a KEEP SET JSON; this module parses it and deletes every component
// directory not represented. src/index.ts is updated accordingly.

import { readFileSync, writeFileSync, existsSync, rmSync, readdirSync, statSync } from "node:fs";
import { resolve, join } from "node:path";

const TIERS = ["atoms", "molecules", "organisms"];

// Extract the last KEEP SET block from a combined stdout blob.
// Returns parsed JSON (possibly `{ components: null }`), or null if absent.
export function extractKeepSet(stdout) {
  const re = /=== KEEP SET ===([\s\S]*?)=== END KEEP SET ===/g;
  let last = null;
  let m;
  while ((m = re.exec(stdout))) last = m[1];
  if (!last) return null;
  try {
    return JSON.parse(last.trim());
  } catch {
    return null;
  }
}

// Enumerate every component directory currently under src/components/{tier}/.
export function listDiskComponents(repo) {
  const out = [];
  const base = resolve(repo, "src/components");
  for (const tier of TIERS) {
    const tierDir = join(base, tier);
    if (!existsSync(tierDir)) continue;
    for (const name of readdirSync(tierDir)) {
      const p = join(tierDir, name);
      if (statSync(p).isDirectory()) out.push({ name, tier, dir: p });
    }
  }
  return out;
}

// Given a parsed KEEP SET and the current disk state, compute the delete set.
// Safety rules:
//   - If keepSet is null or keepSet.components is null, return { abort: <reason> }.
//   - If keepSet.components is an empty array AND disk has components, treat as
//     suspicious and abort (a real empty Paper is rare; more likely a broken run).
export function plan(keepSet, diskComponents) {
  if (!keepSet || keepSet.components === undefined) {
    return { abort: "no KEEP SET emitted by sync — skipping prune" };
  }
  if (keepSet.components === null) {
    return { abort: "sync marked KEEP SET as null (Paper unreachable) — skipping prune" };
  }
  if (!Array.isArray(keepSet.components)) {
    return { abort: "KEEP SET.components is not an array — skipping prune" };
  }
  if (keepSet.components.length === 0 && diskComponents.length > 0) {
    return { abort: "KEEP SET is empty but disk has components — refusing to delete everything" };
  }

  // Name match is case-insensitive on the filename — but we preserve the
  // disk spelling when reporting.
  const keepLower = new Set(
    keepSet.components.filter((c) => c && c.name).map((c) => String(c.name).toLowerCase())
  );
  const toDelete = diskComponents.filter((d) => !keepLower.has(d.name.toLowerCase()));
  const kept = diskComponents.filter((d) => keepLower.has(d.name.toLowerCase()));
  return { abort: null, kept, toDelete };
}

// Rewrite src/index.ts so its `export * from "./components/<tier>/<Name>"`
// lines match the keep set exactly. Leaves non-component lines untouched.
export function updateIndexBarrel(repo, keepComponents) {
  const p = resolve(repo, "src/index.ts");
  if (!existsSync(p)) return { changed: false, reason: "src/index.ts missing" };
  const source = readFileSync(p, "utf8");
  const lines = source.split("\n");

  const keepPaths = new Set(
    keepComponents.map((c) => `./components/${c.tier}/${c.name}`)
  );

  const exportLineRe = /^\s*export\s+\*\s+from\s+["'`](\.\/components\/[^"'`]+)["'`]\s*;?\s*$/;
  const next = [];
  let removed = 0;
  for (const line of lines) {
    const m = line.match(exportLineRe);
    if (m) {
      if (keepPaths.has(m[1])) next.push(line);
      else { removed++; continue; }
    } else {
      next.push(line);
    }
  }

  // Add any keep-set component that wasn't already exported.
  const existing = new Set(
    lines
      .map((l) => l.match(exportLineRe)?.[1])
      .filter(Boolean)
  );
  const added = [];
  for (const c of keepComponents) {
    const path = `./components/${c.tier}/${c.name}`;
    if (existing.has(path)) continue;
    next.push(`export * from "${path}";`);
    added.push(path);
  }

  const newSource = next.join("\n");
  if (newSource === source) return { changed: false, removed: 0, added: [] };
  writeFileSync(p, newSource);
  return { changed: true, removed, added };
}

// Delete a single component directory; if its tier directory is empty
// afterwards, delete that too.
function deleteComponent(repo, comp) {
  rmSync(comp.dir, { recursive: true, force: true });
  const tierDir = resolve(repo, "src/components", comp.tier);
  try {
    if (existsSync(tierDir) && readdirSync(tierDir).length === 0) rmSync(tierDir, { recursive: true, force: true });
  } catch { /* ignore */ }
}

// Execute the prune plan. Returns { deleted: [...], index: {removed, added} }
// or { abort } if the plan aborted.
export function executePrune(repo, plan) {
  if (plan.abort) return { abort: plan.abort };
  for (const c of plan.toDelete) deleteComponent(repo, c);
  const index = updateIndexBarrel(repo, plan.kept);
  return { deleted: plan.toDelete.map((d) => ({ name: d.name, tier: d.tier })), index };
}
