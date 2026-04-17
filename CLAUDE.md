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

## Paper → Storybook Sync Protocol

This repo syncs components from the **Paper** design tool via MCP. The source of truth is the **"Storybook" page** in the **"Logical ink"** Paper file.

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
- Artboard name → Component name (e.g., "Buttons" → Button)
- Rows = variants (Primary, Secondary, Tertiary, Disabled)
- Columns = sizes (sm, md, lg)
- Extra items in a row = states (Hover)

### CRITICAL: Always read computed styles for text nodes
Never guess font sizes or line-heights from token names. Always call `get_computed_styles` on the actual text nodes inside each component to get exact `fontSize`, `lineHeight`, `fontWeight`, and `fontFamily`.

## ADHOC Pipeline

Per-variant triage queue. Every prop combination a story can produce is a "variant"; any non-`VERIFIED` variant is flagged for review.

- `ADHOC.json` — source of truth (keyed on `component × variantSig`)
- `ADHOC.md` — human-readable view, regenerated on every write
- Panel: **ADHOC** tab in Storybook (tool button with live open count)

Lifecycle:
1. **Auto-flag on sync** — after every `yarn dev:sync` run, new variants appear in the triage inbox as `UNVERIFIED` with `flaggedBy: sync`.
2. **Manual flag** — from the panel's "Manual flag" section, pick any `(component, variant)` combo.
3. **Approve** → status flips to `VERIFIED` and persists forever.
4. **Request change** — write a description; the server spawns Claude with the (component, variant, description) triple and Claude updates both the React source and the Paper artboard via MCP.
5. **Ignore** — marks `IGNORED` (kept in registry but off the inbox).

`VERIFIED` persists across syncs. Variants do not re-open when the file changes.
