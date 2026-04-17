import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, mkdirSync } from "node:fs";
import { resolve, join, relative, dirname } from "node:path";

// ---------- Registry (JSON source of truth) ----------

export function registryPath(root) {
  return resolve(root, "ADHOC.json");
}

export function viewPath(root) {
  return resolve(root, "ADHOC.md");
}

export function readRegistry(root) {
  const p = registryPath(root);
  if (!existsSync(p)) return { version: 1, entries: [] };
  try {
    return JSON.parse(readFileSync(p, "utf8"));
  } catch {
    return { version: 1, entries: [] };
  }
}

export function writeRegistry(root, reg) {
  writeFileSync(registryPath(root), JSON.stringify(reg, null, 2) + "\n");
  writeFileSync(viewPath(root), renderMarkdown(reg));
}

function renderMarkdown(reg) {
  const rows = reg.entries
    .slice()
    .sort(
      (a, b) =>
        a.component.localeCompare(b.component) || a.variantSig.localeCompare(b.variantSig)
    )
    .map(
      (e) =>
        `| ${e.component} | \`${e.variantSig}\` | ${e.status} | ${(e.description || "").replace(/\|/g, "\\|")} | ${e.flaggedBy} | ${e.flaggedAt.slice(0, 10)} |`
    )
    .join("\n");
  return (
    `# ADHOC Registry\n\n` +
    `> Source of truth: \`ADHOC.json\`. This file is regenerated on every write.\n` +
    `> Statuses: UNVERIFIED | CHANGE_REQUESTED | VERIFIED | IGNORED\n\n` +
    `| Component | Variant | Status | Description | Source | Flagged |\n` +
    `|-----------|---------|--------|-------------|--------|---------|\n` +
    (rows || "_(no entries)_") +
    "\n"
  );
}

export function upsertEntry(reg, entry) {
  const idx = reg.entries.findIndex(
    (e) => e.component === entry.component && e.variantSig === entry.variantSig
  );
  if (idx >= 0) {
    reg.entries[idx] = { ...reg.entries[idx], ...entry };
    return reg.entries[idx];
  }
  reg.entries.push(entry);
  return entry;
}

export function findEntry(reg, component, variantSig) {
  return reg.entries.find((e) => e.component === component && e.variantSig === variantSig);
}

export function removeEntry(reg, component, variantSig) {
  const idx = reg.entries.findIndex(
    (e) => e.component === component && e.variantSig === variantSig
  );
  if (idx >= 0) reg.entries.splice(idx, 1);
}

// ---------- Variant enumeration ----------

export function listComponents(root) {
  const out = [];
  const base = resolve(root, "src/components");
  if (!existsSync(base)) return out;
  walk(base, (file) => {
    if (!file.endsWith(".stories.tsx")) return;
    const source = readFileSync(file, "utf8");
    const component = parseComponentName(source, file);
    if (!component) return;
    const dims = parseArgTypeDimensions(source);
    const variants = cartesian(dims);
    out.push({
      component,
      file: relative(root, file),
      dims,
      variants: variants.map((v) => ({ args: v, sig: signature(v) })),
    });
  });
  return out;
}

function walk(dir, cb) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) walk(p, cb);
    else cb(p);
  }
}

function parseComponentName(source, file) {
  const m = source.match(/title:\s*["'`]([^"'`]+)["'`]/);
  if (m) {
    const parts = m[1].split("/");
    return parts[parts.length - 1];
  }
  const base = file.split("/").pop();
  return base ? base.replace(".stories.tsx", "") : null;
}

export function parseArgTypeDimensions(source) {
  const block = extractObjectBlock(source, "argTypes");
  if (!block) return {};
  const dims = {};
  const keyRe = /(\w+)\s*:\s*\{([\s\S]*?)\n\s*\}/g;
  let m;
  while ((m = keyRe.exec(block))) {
    const [, key, body] = m;
    const optionsMatch = body.match(/options\s*:\s*\[([^\]]+)\]/);
    if (optionsMatch) {
      const opts = optionsMatch[1]
        .split(",")
        .map((s) => s.trim().replace(/^["'`]|["'`]$/g, ""))
        .filter(Boolean);
      if (opts.length) dims[key] = opts;
      continue;
    }
    if (/control\s*:\s*["'`]boolean["'`]/.test(body) || /type\s*:\s*["'`]boolean["'`]/.test(body)) {
      dims[key] = ["false", "true"];
    }
  }
  return dims;
}

function extractObjectBlock(source, prop) {
  const start = source.search(new RegExp(`${prop}\\s*:\\s*\\{`));
  if (start < 0) return null;
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    const c = source[i];
    if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) return source.slice(open + 1, i);
    }
  }
  return null;
}

function cartesian(dims) {
  const keys = Object.keys(dims).sort();
  if (keys.length === 0) return [{}];
  let out = [{}];
  for (const k of keys) {
    const next = [];
    for (const acc of out) for (const v of dims[k]) next.push({ ...acc, [k]: v });
    out = next;
  }
  return out;
}

export function signature(args) {
  return Object.keys(args)
    .sort()
    .map((k) => `${k}=${args[k]}`)
    .join(",");
}

export function parseSignature(sig) {
  if (!sig) return {};
  const args = {};
  for (const pair of sig.split(",")) {
    const [k, v] = pair.split("=");
    if (k) args[k] = v ?? "";
  }
  return args;
}

// ---------- Sync auto-flag ----------

export function snapshotAllVariants(root) {
  const snap = {};
  for (const c of listComponents(root)) {
    snap[c.component] = c.variants.map((v) => v.sig);
  }
  return snap;
}

export function diffNewVariants(before, after) {
  const added = [];
  for (const [component, sigs] of Object.entries(after)) {
    const prev = new Set(before[component] || []);
    for (const sig of sigs) {
      if (!prev.has(sig)) added.push({ component, variantSig: sig });
    }
  }
  return added;
}
