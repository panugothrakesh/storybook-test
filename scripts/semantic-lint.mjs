// Semantic-standards linter — enforces the design-system scale documented
// in CLAUDE.md. Unlike a code-style linter, this one cares about the
// *values* used (spacing, font size, weight, radius, line-height), not
// how the classes are spelled.
//
// Rules:
//   off-scale-spacing     — px value in padding/margin/gap/size is not a
//                           multiple of 4 (our 4px grid)
//   off-scale-font-size   — font-size px not in {10, 12, 14, 16, 20, 32}
//   off-scale-line-height — line-height px not in {12, 16, 20, 24, 40}
//                           (warn — `leading-[18px]` is an allowed exception
//                           for button md; see CLAUDE.md)
//   off-scale-font-weight — font-weight not in Haffer set {430,570,670,790}
//   off-scale-radius      — border-radius px not in {12, 16, 999}
//   raw-hex-with-token    — raw hex where a semantic token exists
//                           (e.g. "#FC79C1" should be s-action-primary)

import { readFileSync, readdirSync, statSync } from "node:fs";
import { resolve, join, relative, basename, dirname } from "node:path";

// ---------- design-system scale ----------

const SPACING_STEP = 4;
const FONT_SIZES = new Set([10, 12, 14, 16, 20, 32]);
const LINE_HEIGHTS = new Set([12, 16, 20, 24, 40]);
const FONT_WEIGHTS = new Set([430, 570, 670, 790]);
const RADII = new Set([0, 12, 16, 999]);
// Spacing points explicitly named in the scale (for the suggest-token hint).
const SPACING_TOKENS = new Map([
  [0, "0"], [4, "1"], [8, "2"], [12, "3"], [16, "4"], [20, "5"],
  [24, "6"], [32, "8"], [48, "12"], [64, "16"],
]);

const HEX_TO_TOKEN = {
  "#FC79C1": "s-action-primary",
  "#FF65BA": "s-action-primary-hover",
  "#473C75": "s-action-secondary / s-text-primary",
  "#402E8E": "s-action-secondary-hover",
  "#FFC4E4": "s-action-tertiary",
  "#908AAD": "s-text-secondary",
  "#FFFFFF": "white",
  "#E4EBF2": "s-background-base",
  "#1DC089": "s-status-success",
  "#FF005C": "s-status-error",
};

// Utilities that carry a spacing value.
const SPACING_UTILS = new Set([
  "p", "px", "py", "pt", "pb", "pl", "pr",
  "m", "mx", "my", "mt", "mb", "ml", "mr",
  "gap", "gap-x", "gap-y", "space-x", "space-y",
  "h", "w", "min-h", "min-w", "max-h", "max-w",
  "top", "bottom", "left", "right", "inset",
]);

// ---------- helpers ----------

function walk(dir, pred, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) walk(p, pred, out);
    else if (pred(p)) out.push(p);
  }
  return out;
}

export function listComponentFiles(repo) {
  const root = resolve(repo, "src/components");
  return walk(root, (p) => p.endsWith(".tsx") && !p.endsWith(".stories.tsx"));
}

// Extract class-like string literals with 1-indexed line numbers.
function extractClassStringsWithLines(source) {
  const out = [];
  const re = /(["'`])([^"'`\n]{0,500}?)\1/g;
  let m;
  while ((m = re.exec(source))) {
    const raw = m[2];
    if (!raw.trim()) continue;
    if (!/[\w-]/.test(raw)) continue;
    const line = source.slice(0, m.index).split("\n").length;
    out.push({ raw, line });
  }
  return out;
}

function normaliseHex(h) {
  const s = h.toUpperCase();
  if (s.length === 4) return "#" + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
  return s;
}

// Parse `gf-<util>-[<value>]` or `<util>-[<value>]`. Returns
// { util, value } or null. Strips variant prefixes like `hover:`.
function parseBracketedUtility(token) {
  const stripped = token.replace(/^(?:[a-z-]+:)+/, "");
  const m = stripped.match(/^(?:gf-)?([a-z-]+?)-\[([^\]]+)\]$/);
  if (!m) return null;
  return { util: m[1], value: m[2], raw: stripped };
}

// Parse px value. Returns number or null.
function parsePx(val) {
  const m = val.match(/^-?(\d+(?:\.\d+)?)px$/);
  return m ? Number(m[1]) : null;
}

// ---------- rules ----------

function ruleSpacing(file, line, token, violations) {
  const u = parseBracketedUtility(token);
  if (!u || !SPACING_UTILS.has(u.util)) return;
  const px = parsePx(u.value);
  if (px === null) return; // e.g. "fit-content", "auto", "100%"
  if (px === 0 || px % SPACING_STEP === 0) {
    // On-scale multiple of 4. Suggest named token if one exists.
    const suggest = SPACING_TOKENS.get(px);
    if (suggest !== undefined) {
      violations.push({
        file, line, rule: "prefer-spacing-token", severity: "warn",
        message: `\`${u.raw}\` — use the named token \`gf-${u.util}-${suggest}\``,
        actual: `${px}px`,
        expected: `gf-${u.util}-${suggest}`,
      });
    }
    return;
  }
  violations.push({
    file, line, rule: "off-scale-spacing", severity: "danger",
    message: `\`${u.raw}\` — ${px}px is not a multiple of 4; nearest on-grid: ${Math.round(px / 4) * 4}px`,
    actual: `${px}px`,
    expected: `a multiple of 4px (our spacing grid)`,
  });
}

function ruleFontSize(file, line, token, violations) {
  const u = parseBracketedUtility(token);
  if (!u) return;
  if (u.util !== "text") return;
  const px = parsePx(u.value);
  if (px === null) return;
  if (FONT_SIZES.has(px)) return;
  violations.push({
    file, line, rule: "off-scale-font-size", severity: "danger",
    message: `font size ${px}px is not in the typography scale`,
    actual: `${px}px`,
    expected: `one of 10, 12, 14, 16, 20, 32 px (text-h6…h1)`,
  });
}

function ruleLineHeight(file, line, token, violations) {
  const u = parseBracketedUtility(token);
  if (!u) return;
  if (u.util !== "leading") return;
  const px = parsePx(u.value);
  if (px === null) return;
  if (LINE_HEIGHTS.has(px)) return;
  violations.push({
    file, line, rule: "off-scale-line-height", severity: "warn",
    message: `line-height ${px}px is off-scale (button md's 18px is an allowed exception — otherwise fix this)`,
    actual: `${px}px`,
    expected: `one of 12, 16, 20, 24, 40 px`,
  });
}

function ruleFontWeight(file, line, token, violations) {
  const u = parseBracketedUtility(token);
  if (!u) return;
  if (u.util !== "font") return;
  const n = Number(u.value);
  if (!Number.isFinite(n)) return; // not a numeric weight
  if (FONT_WEIGHTS.has(n)) return;
  violations.push({
    file, line, rule: "off-scale-font-weight", severity: "danger",
    message: `font-weight ${n} is not a Haffer weight`,
    actual: String(n),
    expected: `one of 430 (regular), 570 (medium), 670 (semibold), 790 (bold)`,
  });
}

function ruleRadius(file, line, token, violations) {
  const u = parseBracketedUtility(token);
  if (!u) return;
  if (u.util !== "rounded" && !u.util.startsWith("rounded-")) return;
  const px = parsePx(u.value);
  if (px === null) return;
  if (RADII.has(px)) return;
  violations.push({
    file, line, rule: "off-scale-radius", severity: "danger",
    message: `border-radius ${px}px is off-scale`,
    actual: `${px}px`,
    expected: `12 (corner-inner), 16 (corner-outer), or 999 (corner-full)`,
  });
}

function ruleRawHex(file, line, tokenString, violations) {
  // Scan the whole class string for raw hex that maps to a token.
  const re = /#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b/g;
  let m;
  while ((m = re.exec(tokenString))) {
    const hex = normaliseHex(m[0]);
    const token = HEX_TO_TOKEN[hex];
    if (!token) continue;
    violations.push({
      file, line, rule: "raw-hex-with-token", severity: "danger",
      message: `raw hex ${hex} — use token \`${token}\``,
      actual: hex,
      expected: token,
    });
  }
}

// ---------- driver ----------

const PER_TOKEN_RULES = [ruleSpacing, ruleFontSize, ruleLineHeight, ruleFontWeight, ruleRadius];
const PER_STRING_RULES = [ruleRawHex];

export function lintFile(repo, file) {
  const source = readFileSync(file, "utf8");
  const rel = relative(repo, file);
  const strings = extractClassStringsWithLines(source);
  const violations = [];
  for (const { raw, line } of strings) {
    for (const rule of PER_STRING_RULES) rule(rel, line, raw, violations);
    for (const tok of raw.split(/\s+/).filter(Boolean)) {
      for (const rule of PER_TOKEN_RULES) rule(rel, line, tok, violations);
    }
  }
  return violations;
}

export function lintAll(repo) {
  const byComponent = {};
  for (const f of listComponentFiles(repo)) {
    const name = basename(f, ".tsx");
    if (basename(dirname(f)) !== name) continue;
    const vs = lintFile(repo, f);
    if (vs.length) byComponent[name] = vs;
  }
  return byComponent;
}

// Build a one-line human-readable note. The panel can still display the
// full violation array if it wants the fine-grained breakdown.
export function summariseViolations(vs) {
  const dangers = vs.filter((v) => v.severity === "danger");
  const rep = dangers[0] || vs[0];
  const rest = vs.length - 1;
  const label = rep.severity === "danger" ? "danger" : "warn";
  const head = `auto-lint (${label}): ${rep.message}`;
  return rest > 0 ? `${head} (+${rest} more)` : head;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const repo = resolve(process.cwd());
  const all = lintAll(repo);
  let total = 0;
  for (const [name, vs] of Object.entries(all)) {
    console.log(`\n${name} (${vs.length})`);
    for (const v of vs) {
      console.log(`  ${v.severity.padEnd(6)} ${v.rule.padEnd(22)} ${v.file}:${v.line}  ${v.message}`);
      total++;
    }
  }
  console.log(`\n${Object.keys(all).length} components with issues, ${total} violations total`);
  process.exit(total > 0 ? 1 : 0);
}
