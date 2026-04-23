# CLAUDE.md

## Commands

```bash
yarn install                   # Install dependencies
yarn build                     # TypeScript check + Vite library build
yarn lint                      # ESLint (zero warnings enforced)
yarn storybook                 # Dev server at localhost:6006
yarn build-storybook           # Build static Storybook
yarn sync:server               # Paper sync HTTP bridge on :6007
yarn dev:sync                  # Storybook + sync server together (recommended)
```

## Architecture

**@gardenfi/garden-storybook** is a React 19 component library published as ESM, built with Vite and styled with Tailwind CSS (prefix: `gf-`). Cloned from garden-book infrastructure.

### Component Hierarchy (Atomic Design)

- `src/components/atoms/` — Base components (Button, etc.)
- `src/components/molecules/` — Composed components
- `src/components/organisms/` — Full sections

Each component directory contains: `ComponentName.tsx`, `index.ts` (barrel export), `ComponentName.stories.tsx`.

### Key Patterns

- **CVA for variants**: Components define variants with `class-variance-authority`.
- **`cn()` utility** (`src/utils/utils.ts`): Wraps `clsx` + `tailwind-merge`. Use for all className composition.
- **Props extend native HTML attributes**: Components extend `React.ButtonHTMLAttributes`, `React.HTMLAttributes<HTMLDivElement>`, etc.
- **Tailwind prefix**: All classes use `gf-` prefix.
- **Font**: Haffer with non-standard weights: regular=430, medium=570, semibold=670, bold=790.

### Design Token System

`fig2tw-plugin.js` bridges Figma/Paper variables to Tailwind via CSS custom properties. Always use semantic tokens in components. The design tokens are documented on the Storybook page in Paper under three reference artboards.

#### Typography (Font: Haffer)
| Style       | Size  | Line Height | Weight | Tailwind class                                       |
|-------------|-------|-------------|--------|------------------------------------------------------|
| H1 Medium   | 32px  | 40px (xl)   | 570    | `gf-text-text-h1 gf-leading-text-xl gf-font-medium`  |
| H2 Medium   | 20px  | 24px (l)    | 570    | `gf-text-text-h2 gf-leading-text-l gf-font-medium`   |
| H2 Regular  | 20px  | 24px (l)    | 430    | `gf-text-text-h2 gf-leading-text-l gf-font-regular`  |
| H3 Medium   | 16px  | 20px (m)    | 570    | `gf-text-text-h3 gf-leading-text-m gf-font-medium`   |
| H3 Regular  | 16px  | 20px (m)    | 430    | `gf-text-text-h3 gf-leading-text-m gf-font-regular`  |
| H4 Medium   | 14px  | 20px (m)    | 570    | `gf-text-text-h4 gf-leading-text-m gf-font-medium`   |
| H4 Regular  | 14px  | 20px (m)    | 430    | `gf-text-text-h4 gf-leading-text-m gf-font-regular`  |
| H5 Medium   | 12px  | 16px (s)    | 570    | `gf-text-text-h5 gf-leading-text-s gf-font-medium`   |
| H5 Regular  | 12px  | 16px (s)    | 430    | `gf-text-text-h5 gf-leading-text-s gf-font-regular`  |
| H6 Medium   | 10px  | 12px (xs)   | 570    | `gf-text-text-h6 gf-leading-text-xs gf-font-medium`  |
| H6 Regular  | 10px  | 12px (xs)   | 430    | `gf-text-text-h6 gf-leading-text-xs gf-font-regular` |

NOTE: Button text uses 18px line-height for md size which has no token — use `gf-leading-[18px]`.

#### Colors
**Action**: `s-action-primary` (#FC79C1), `s-action-primary-hover` (#FF65BA), `s-action-secondary` (#473C75), `s-action-secondary-hover` (#402E8E), `s-action-tertiary` (#FFC4E4)
**Text**: `s-text-primary` (#473C75), `s-text-secondary` (#908AAD), `white` (#FFFFFF)
**Background**: `s-background-base` (#E4EBF2), `s-background-white` (#FFFFFF), overlays at 70/50/30/10% opacity
**Status**: `s-status-success` (#1DC089), `s-status-error` (#FF005C)

#### Spacing (multiples of 4px)
1=4px, 2=8px, 3=12px, 4=16px, 5=20px, 6=24px, 8=32px, 12=48px, 16=64px

#### Corner Radius
Inner=12px (`gf-rounded-corner-inner`), Outer=16px (`gf-rounded-corner-outer`), Full=999px (`gf-rounded-corner-full`)

#### Effects
Background Blur 150: `gf-backdrop-blur-[150px]`, Background Blur 12: `gf-backdrop-blur-[12px]`

## Sub-Claude authentication (required for sync)

The sync server shells out to `claude -p ...` in a child process. That child needs its own authentication with Anthropic — the parent-Claude you chat with doesn't pass credentials down.

**If sync exits with `Failed to authenticate. API Error: 401`:**
1. In the terminal where you run `yarn sync:server` (or `yarn dev:sync`), run `claude login` (or paste a valid API key: `export ANTHROPIC_API_KEY=sk-ant-...`).
2. Verify with `claude -p "ping"` — it should answer without 401.
3. Restart the sync server and click Sync again.

The panel surfaces this as an actionable error instead of a stack trace. Prune and lint are skipped on failed runs, so no state leaks from a half-broken sync.

## Paper → Storybook Sync Protocol

This repo syncs components from the **Paper** design tool via MCP. The source of truth is the page + file declared in [paper.config.json](paper.config.json) — defaults `"Storybook"` page in the `"Logical ink"` file.

### paper.config.json

```json
{
  "fileName": "Logical ink",
  "storybookPage": "Storybook",
  "adhocPage": "ADHOC"
}
```

Change these three values when installing on a new machine that uses a differently-named Paper file. Every sync/push/pull/prune prompt templates `{{PAPER_FILE}}`, `{{STORYBOOK_PAGE}}`, `{{ADHOC_PAGE}}` from this file before sending to Claude — no other edits needed.

### When to sync

Sync automatically or when the user says "sync", "fetch", "update storybook", or any variation.

### How to sync

1. Call `get_basic_info` — lists all artboards on the Storybook page. Each artboard = one component.
2. For each artboard, call `get_tree_summary` (depth 10) to understand variant structure.
3. Call `get_computed_styles` on ALL nodes (containers AND text nodes) to get exact:
   - Font family, weight, size, line-height (DO NOT guess — read from Paper)
   - Colors, backgrounds, border-radius, padding, height
4. Call `get_jsx` for reference layout structure.
5. Map raw hex colors → semantic tokens:
   | Hex        | Token                      |
   |------------|----------------------------|
   | `#FC79C1`  | `s-action-primary`         |
   | `#FF65BA`  | `s-action-primary-hover`   |
   | `#473C75`  | `s-action-secondary`       |
   | `#402E8E`  | `s-action-secondary-hover` |
   | `#FFC4E4`  | `s-action-tertiary`        |
   | `#908AAD`  | `s-text-secondary`         |
   | `#FFFFFF`  | white                      |
   | `#E4EBF2`  | `s-background-base`        |
6. Map font sizes to tokens (verify against computed styles, don't assume):
   | Pixels | Token      |
   |--------|------------|
   | 10px   | `text-h6`  |
   | 12px   | `text-h5`  |
   | 14px   | `text-h4`  |
   | 16px   | `text-h3`  |
   | 20px   | `text-h2`  |
   | 32px   | `text-h1`  |
7. Map line-heights (use arbitrary `gf-leading-[Xpx]` if no token matches):
   | Pixels | Token     |
   |--------|-----------|
   | 12px   | `text-xs` |
   | 16px   | `text-s`  |
   | 20px   | `text-m`  |
   | 24px   | `text-l`  |
   | 40px   | `text-xl` |
8. Generate CVA component + stories + barrel export.
9. Update `src/index.ts` if new component.
10. Run `tsc --noEmit` to verify.

### Artboard conventions
- Artboard name → Component name (e.g., "Atoms - Buttons" → `Button`, "Molecules - Input Fields" → `InputField`).
- A grouping artboard like "Molecules - Misc" maps to ONE component PER section heading inside (`Asset Select` → `AssetSelect`, `Chain Row` → `ChainRow`, etc.).
- `Design Tokens - *` artboards produce NO components.
- Rows = variants (Primary, Secondary, Tertiary, Disabled)
- Columns = sizes (sm, md, lg)
- Extra items in a row = states (Hover)

### Pruning — Paper is the source of truth

Every sync **deterministically** prunes `src/components/` to match Paper:

1. Claude (headless) enumerates Paper's Storybook page and, before its final summary, prints a machine-readable block:
   ```
   === KEEP SET ===
   { "components": [ { "name": "Button", "tier": "atoms" }, ... ] }
   === END KEEP SET ===
   ```
2. [scripts/prune.mjs](scripts/prune.mjs) parses that block in the sync server after Claude exits, walks `src/components/{atoms,molecules,organisms}/`, and deletes every directory whose name is not in the keep set. `src/index.ts` is rewritten in sync to drop the removed `export *` lines.

**Safety rules** (prune aborts without deleting if any fires):
- KEEP SET block missing
- `components: null` (Claude signalled Paper unreachable / parse failure)
- Empty `[]` when disk has components (refuses to wipe everything)

**On-demand prune**: `POST /api/sync/prune` spawns a lightweight Claude run that uses [.claude/prune-prompt.md](.claude/prune-prompt.md) — it *only* emits the KEEP SET (no code writes) so the server can prune without a full sync. The **"Prune only"** button in the Paper Sync panel hits this endpoint.

### CRITICAL: Always read computed styles for text nodes
Never guess font sizes or line-heights from token names. Always call `get_computed_styles` on the actual text nodes inside each component to get exact `fontSize`, `lineHeight`, `fontWeight`, and `fontFamily`.

## ADHOC Pipeline (tag-based)

Per-**story** triage queue. The source of truth is the story file itself — a story tagged `adhoc` is in the queue. There is no sidecar JSON registry.

```tsx
export const Primary: Story = {
  args: { variant: "primary", size: "md" },
  tags: ["adhoc"],                                     // ← in the queue
  parameters: { adhoc: { note: "fix 16px padding" } }, // ← optional change-request
};
```

Panel: **ADHOC** tab in Storybook (tool button shows live count of flagged stories).

### Lifecycle

1. **Flag** — click "Flag as ADHOC" in the panel while viewing any story (optionally with a note), or hand-edit the story file to add `"adhoc"` to its `tags` array.
2. **Push → Paper ADHOC page** — server spawns Claude with [adhoc-push-prompt.md](.claude/adhoc-push-prompt.md). For each flagged story, an artboard named `ADHOC / <Component> / <StoryExport>` is created/updated on Paper's **ADHOC page** (not the Storybook page).
3. **Designer edits in Paper** — directly on the artboards under the ADHOC page.
4. **Pull ← Paper ADHOC page** — server spawns Claude with [adhoc-pull-prompt.md](.claude/adhoc-pull-prompt.md). Reads the ADHOC page artboards, maps each back to its story, updates the story's `args` (and the component source if a structural change is required). The `adhoc` tag stays on until you approve.
5. **Approve** — "Approve (unflag)" in the panel removes the `adhoc` tag + `parameters.adhoc` from the story file. Story leaves the queue.

The Paper → Storybook sync (`/api/sync/start`, sync-prompt.md) is unchanged and ignores the ADHOC page entirely — it only processes the Storybook page.

### Endpoints (exposed by `yarn sync:server` on :6007)

```
GET  /api/adhoc/stories              — all stories + their tags + notes
POST /api/adhoc/flag    {storyId, note?}   — add "adhoc" tag to story
POST /api/adhoc/unflag  {storyId}          — remove "adhoc" tag (approve)
POST /api/adhoc/note    {storyId, note}    — update parameters.adhoc.note
POST /api/adhoc/push    {storyIds?}        — push flagged stories → Paper ADHOC page
POST /api/adhoc/pull    {storyIds?}        — pull Paper ADHOC artboards → stories
GET  /api/adhoc/lint                       — report of semantic-lint violations by component
POST /api/adhoc/lint/run                   — run linter + auto-flag/clear lint entries
POST /api/adhoc/commit  {message, paths?}  — git add + commit
```

If `storyIds` is omitted from push/pull, every story currently tagged `adhoc` is processed.

## Semantic post-check

After every Paper → Storybook sync the server runs [semantic-lint.mjs](scripts/semantic-lint.mjs) against every component file. Any component that violates a rule has **all of its stories auto-flagged** with:

```tsx
parameters: { adhoc: { note: "<reason>", severity: "danger", source: "lint" } }
```

The panel renders these with a red **DANGER** badge and a purple **AUTO-LINT** marker, plus a "Why flagged" explainer that names the rule, the offending class, and the semantic token it should have used.

A user-flagged story (source omitted, or `"user"`) is never overwritten by lint. When the violation is fixed in the component source, the next sync — or clicking **Run semantic lint** in the panel — automatically clears the auto-flag. Manual flags must be approved manually.

### Rules (design-system scale)

These rules check *values*, not code style — any off-scale pixel value trips them.

| ID | Severity | What it catches | Scale |
|-----|----------|----------------|-------|
| `off-scale-spacing` | danger | Padding/margin/gap/size in px that isn't a multiple of 4 | multiples of 4px |
| `prefer-spacing-token` | warn | On-scale bracketed value where a named token exists (e.g. `gf-p-[16px]` → `gf-p-4`) | see Spacing in §Design Token System |
| `off-scale-font-size` | danger | `text-[Xpx]` with a non-typography size | 10, 12, 14, 16, 20, 32 px |
| `off-scale-line-height` | warn | `leading-[Xpx]` not on scale (button md's 18px is an allowed exception) | 12, 16, 20, 24, 40 px |
| `off-scale-font-weight` | danger | `font-[XXX]` not in the Haffer weight set | 430 / 570 / 670 / 790 |
| `off-scale-radius` | danger | `rounded-[Xpx]` not on scale | 12 (inner), 16 (outer), 999 (full) |
| `raw-hex-with-token` | danger | Raw hex where a semantic token exists, e.g. `#FC79C1` → `s-action-primary` | see Colors in §Design Token System |

Each violation carries `{rule, severity, message, actual, expected, file, line}` — the panel displays this as a row-per-rule explanation under every auto-flagged story. When the push flow sends a story to Paper's ADHOC page, the same explanation is rendered as a banner *inside the artboard* so the designer sees why it arrived there.

Add more rules in `scripts/semantic-lint.mjs` under `PER_TOKEN_RULES` or `PER_STRING_RULES`. The CLI is standalone: `node scripts/semantic-lint.mjs` exits 1 if any violations are present, handy for CI.
