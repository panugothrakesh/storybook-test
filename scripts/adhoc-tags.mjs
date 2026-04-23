// Tag-based ADHOC source of truth.
//
// The "registry" is the stories themselves — any story with tag "adhoc"
// is in the triage queue. This file reads + mutates story files.

import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { resolve, join, relative } from "node:path";

const STORIES_GLOB_ROOT = "src/components";

export function storiesRoot(repo) {
  return resolve(repo, STORIES_GLOB_ROOT);
}

export function walkStoryFiles(repo) {
  const root = storiesRoot(repo);
  const files = [];
  if (!existsSync(root)) return files;
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      const s = statSync(p);
      if (s.isDirectory()) walk(p);
      else if (p.endsWith(".stories.tsx") || p.endsWith(".stories.ts")) files.push(p);
    }
  };
  walk(root);
  return files;
}

// kebab-case for Storybook's story ID scheme.
export function kebab(s) {
  return String(s)
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[_\s]+/g, "-")
    .replace(/\//g, "-")
    .toLowerCase();
}

// Build `{title}--{storyExport}` → the canonical Storybook story ID.
export function storyId(title, storyExport) {
  return `${kebab(title)}--${kebab(storyExport)}`;
}

// Match the meta-object's title. Example: `title: "Atoms/Button"`.
const TITLE_RE = /title\s*:\s*["'`]([^"'`]+)["'`]/;

// Match each named `export const Foo: Story = { ... };` block.
// Greedy-balanced so we only capture the outer body.
function* iterStoryExports(source) {
  const re = /export\s+const\s+([A-Z][A-Za-z0-9_]*)\s*(?::\s*[A-Za-z0-9_<>]+)?\s*=\s*\{/g;
  let m;
  while ((m = re.exec(source))) {
    const exportName = m[1];
    const openIdx = source.indexOf("{", m.index);
    if (openIdx < 0) continue;
    const endIdx = matchBrace(source, openIdx);
    if (endIdx < 0) continue;
    yield {
      exportName,
      startIdx: m.index,
      openIdx,
      endIdx,
      body: source.slice(openIdx + 1, endIdx),
    };
    re.lastIndex = endIdx;
  }
}

function matchBrace(src, openIdx) {
  let depth = 0;
  let inStr = null;
  let escape = false;
  for (let i = openIdx; i < src.length; i++) {
    const c = src[i];
    if (escape) { escape = false; continue; }
    if (inStr) {
      if (c === "\\") { escape = true; continue; }
      if (c === inStr) inStr = null;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") { inStr = c; continue; }
    if (c === "{") depth++;
    else if (c === "}") { depth--; if (depth === 0) return i; }
  }
  return -1;
}

// Extract `tags: ["foo", "bar"]` from a story body. Returns [] if absent.
export function readTags(body) {
  const m = body.match(/tags\s*:\s*\[([\s\S]*?)\]/);
  if (!m) return [];
  return m[1]
    .split(",")
    .map((s) => s.trim().replace(/^["'`]|["'`]$/g, ""))
    .filter(Boolean);
}

// Extract the `parameters.adhoc` block. Returns {note, severity, source}.
// Severity is one of: "" | "warn" | "danger".
// Source   is one of: "" | "user" | "lint".
export function readAdhocMeta(body) {
  const m = body.match(/adhoc\s*:\s*\{([^}]*)\}/);
  if (!m) return { note: "", severity: "", source: "" };
  const inner = m[1];
  const pick = (key) => {
    const r = inner.match(new RegExp(`${key}\\s*:\\s*["'\`]([^"'\`]*)["'\`]`));
    return r ? r[1] : "";
  };
  return { note: pick("note"), severity: pick("severity"), source: pick("source") };
}

// Back-compat shim.
export function readAdhocNote(body) {
  return readAdhocMeta(body).note;
}

// Scan every story file in the repo. Returns a flat array of {storyId, …}.
export function listStories(repo) {
  const out = [];
  for (const file of walkStoryFiles(repo)) {
    const source = readFileSync(file, "utf8");
    const titleMatch = source.match(TITLE_RE);
    if (!titleMatch) continue;
    const title = titleMatch[1];
    const component = title.split("/").pop();
    for (const st of iterStoryExports(source)) {
      const tags = readTags(st.body);
      const meta = readAdhocMeta(st.body);
      out.push({
        id: storyId(title, st.exportName),
        title,
        component,
        storyExport: st.exportName,
        tags,
        note: meta.note,
        severity: meta.severity,
        source: meta.source,
        file: relative(repo, file),
        isAdhoc: tags.includes("adhoc"),
      });
    }
  }
  return out;
}

// Only stories carrying the "adhoc" tag.
export function listAdhocStories(repo) {
  return listStories(repo).filter((s) => s.isAdhoc);
}

// Find by Storybook ID.
export function findStoryById(repo, id) {
  return listStories(repo).find((s) => s.id === id) || null;
}

// ---------- Tag mutations ----------
//
// These do regex-based edits on the story file. Good enough for
// the standard `export const Foo: Story = { args: {...}, tags: [...] }`
// pattern used throughout this repo. If the user has an exotic
// formatting we'll fall back to leaving a comment marker.

function mutateStoryBody(source, exportName, transform) {
  for (const st of iterStoryExports(source)) {
    if (st.exportName !== exportName) continue;
    const newBody = transform(st.body);
    if (newBody === st.body) return source;
    return source.slice(0, st.openIdx + 1) + newBody + source.slice(st.endIdx);
  }
  throw new Error(`story export "${exportName}" not found`);
}

function upsertTags(body, nextTags) {
  const serialised = `tags: [${nextTags.map((t) => JSON.stringify(t)).join(", ")}]`;
  if (/tags\s*:\s*\[[\s\S]*?\]/.test(body)) {
    return body.replace(/tags\s*:\s*\[[\s\S]*?\]/, serialised);
  }
  // Insert after `args: {...}` if present, otherwise at the top of the body.
  const argsM = body.match(/args\s*:\s*\{[\s\S]*?\n\s*\},?/);
  if (argsM) {
    const insertAt = argsM.index + argsM[0].length;
    const sep = body[insertAt - 1] === "," ? "" : ",";
    return body.slice(0, insertAt) + `${sep}\n  ${serialised},` + body.slice(insertAt);
  }
  return `\n  ${serialised},` + body;
}

// Build the { adhoc: {...} } inner object literal, omitting empty fields.
function adhocObjLiteral({ note = "", severity = "", source = "" }) {
  const parts = [];
  if (note) parts.push(`note: ${JSON.stringify(note)}`);
  if (severity) parts.push(`severity: ${JSON.stringify(severity)}`);
  if (source) parts.push(`source: ${JSON.stringify(source)}`);
  return `adhoc: { ${parts.join(", ")} }`;
}

function upsertAdhocNote(body, note, severity = "", source = "") {
  const literal = adhocObjLiteral({ note, severity, source });
  const block = `parameters: { ${literal} }`;

  if (/parameters\s*:\s*\{[\s\S]*?adhoc\s*:\s*\{[\s\S]*?\}/.test(body)) {
    return body.replace(/adhoc\s*:\s*\{[\s\S]*?\}/, literal);
  }
  if (/parameters\s*:\s*\{/.test(body)) {
    return body.replace(/parameters\s*:\s*\{/, `parameters: { ${literal},`);
  }
  // Insert as a new key after tags (or args).
  const tagsM = body.match(/tags\s*:\s*\[[\s\S]*?\],?/);
  const anchor = tagsM || body.match(/args\s*:\s*\{[\s\S]*?\n\s*\},?/);
  if (anchor) {
    const insertAt = anchor.index + anchor[0].length;
    const sep = body[insertAt - 1] === "," ? "" : ",";
    return body.slice(0, insertAt) + `${sep}\n  ${block},` + body.slice(insertAt);
  }
  return `\n  ${block},` + body;
}

function removeAdhocNote(body) {
  // Remove just the adhoc key; keep parameters if it has other keys.
  if (/parameters\s*:\s*\{\s*adhoc\s*:\s*\{[\s\S]*?\}\s*,?\s*\}/.test(body)) {
    return dropKey(body, /parameters\s*:\s*\{\s*adhoc\s*:\s*\{[\s\S]*?\}\s*,?\s*\}/);
  }
  return body.replace(/adhoc\s*:\s*\{[\s\S]*?\}\s*,?/, "");
}

export function addAdhocTag(repo, storyId, note = "", opts = {}) {
  const { severity = "", source: srcTag = "" } = opts;
  const s = findStoryById(repo, storyId);
  if (!s) throw new Error(`story not found: ${storyId}`);
  const full = resolve(repo, s.file);
  const source = readFileSync(full, "utf8");
  let next = mutateStoryBody(source, s.storyExport, (body) => {
    const tags = readTags(body);
    const hasAdhoc = tags.includes("adhoc");
    const nextTags = hasAdhoc ? tags : [...tags, "adhoc"];
    let b = upsertTags(body, nextTags);
    if (note || severity || srcTag) b = upsertAdhocNote(b, note, severity, srcTag);
    return b;
  });
  if (next !== source) writeFileSync(full, next);
  return {
    ...s,
    tags: Array.from(new Set([...s.tags, "adhoc"])),
    isAdhoc: true,
    note: note || s.note,
    severity: severity || s.severity || "",
    source: srcTag || s.source || "",
  };
}

export function removeAdhocTag(repo, storyId) {
  const s = findStoryById(repo, storyId);
  if (!s) throw new Error(`story not found: ${storyId}`);
  const full = resolve(repo, s.file);
  const source = readFileSync(full, "utf8");
  let next = mutateStoryBody(source, s.storyExport, (body) => {
    const tags = readTags(body).filter((t) => t !== "adhoc");
    let b = body;
    if (/tags\s*:\s*\[[\s\S]*?\]/.test(b)) {
      b = tags.length
        ? b.replace(/tags\s*:\s*\[[\s\S]*?\]/, `tags: [${tags.map((t) => JSON.stringify(t)).join(", ")}]`)
        : dropKey(b, /tags\s*:\s*\[[\s\S]*?\]/);
    }
    b = removeAdhocNote(b);
    // Collapse accidental double-blank-lines inside the body.
    b = b.replace(/\n\s*\n\s*\n/g, "\n\n").replace(/,(\s*\n\s*)}/g, ",$1}").replace(/\n\s+\n(\s*})/g, "\n$1");
    return b;
  });
  if (next !== source) writeFileSync(full, next);
  return { ...s, tags: s.tags.filter((t) => t !== "adhoc"), isAdhoc: false, note: "" };
}

// Delete an object-literal key cleanly: the trailing comma is consumed,
// leading whitespace is preserved, and the preceding comma stays intact
// so a sibling key above doesn't become dangling.
function dropKey(body, keyValueRe) {
  return body.replace(
    new RegExp(`(^|,)(\\s*\\n\\s*)${keyValueRe.source}(\\s*,)?`, "m"),
    (_, leadingSep, _leadingWs, _trailingSep) => leadingSep
  );
}

export function setAdhocNote(repo, storyId, note, opts = {}) {
  const { severity = "", source: srcTag = "" } = opts;
  const s = findStoryById(repo, storyId);
  if (!s) throw new Error(`story not found: ${storyId}`);
  if (!s.isAdhoc) throw new Error(`story is not tagged adhoc: ${storyId}`);
  const full = resolve(repo, s.file);
  const source = readFileSync(full, "utf8");
  const next = mutateStoryBody(source, s.storyExport, (body) =>
    upsertAdhocNote(body, note, severity, srcTag)
  );
  if (next !== source) writeFileSync(full, next);
  return { ...s, note, severity: severity || s.severity, source: srcTag || s.source };
}
