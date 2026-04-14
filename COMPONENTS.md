# Components inventory

Snapshot of every component currently in this repo. Use it as the **baseline** to diff against after running "Sync from Paper" — if a sync claims to have updated `Button` but the props/variants below haven't changed, something is wrong.

Last manually refreshed: 2026-04-14.

> **How to verify after a sync:** open the Storybook story listed in each section. Every "variant / size / state" row should be visibly represented. If Paper had a new row/column, there should be a new row here after sync. If not, check the panel log for "skipped" or errors.

---

## Atoms

### Button — [src/components/atoms/Button/Button.tsx](src/components/atoms/Button/Button.tsx)

Story: `Atoms/Button` — [Button.stories.tsx](src/components/atoms/Button/Button.stories.tsx)

| Prop     | Values                                           |
|----------|--------------------------------------------------|
| variant  | `primary`, `secondary`, `tertiary`, `disabled`   |
| size     | `sm` (h-9), `md` (h-10), `lg` (h-12)             |
| disabled | boolean — forces `disabled` variant              |

States rendered in stories:
- Primary / Secondary / Tertiary / Disabled @ md
- Primary @ sm, md, lg (via Small / Large)
- `DefaultStates` grid: 4 variants × 3 sizes
- `HoverStates` grid: same, hover-testable

Tokens used: `s-action-primary`, `s-action-primary-hover`, `s-action-secondary`, `s-action-secondary-hover`, `s-action-tertiary`, `s-background-base`, `s-text-secondary`, `white`, `corner-inner`, `text-h3..h5`.

Sync should detect changes to: background color, hover color, text color, height, radius, font size, line-height, min-width (currently `120px`), horizontal padding (currently `gf-px-6`).

---

## Molecules

### AssetValue — [src/components/molecules/AssetValue/AssetValue.tsx](src/components/molecules/AssetValue/AssetValue.tsx)

Story: `Molecules/AssetValue` — [AssetValue.stories.tsx](src/components/molecules/AssetValue/AssetValue.stories.tsx)

| Prop    | Values                               |
|---------|--------------------------------------|
| value   | string                               |
| icons   | `React.ReactNode[]` (overlap layout) |
| variant | `primary` (text-primary), `secondary` (text-secondary + 70% opacity icons) |

Layout: right-aligned number + left-offset icon stack (18px overlap, 20px icons). Text `text-h3 / leading-text-m / regular`.

Stories: `Primary`, `Secondary`, `AllVariants`.

---

### TabSwitch — [src/components/molecules/TabSwitch/TabSwitch.tsx](src/components/molecules/TabSwitch/TabSwitch.tsx)

Story: `Molecules/TabSwitch` — [TabSwitch.stories.tsx](src/components/molecules/TabSwitch/TabSwitch.stories.tsx)

| Prop         | Values                              |
|--------------|-------------------------------------|
| tabs         | `string[]`                          |
| defaultIndex | number (default 0)                  |
| onChange     | `(i: number) => void`               |

Visual: full-corner pill container `bg-white/50`, active tab `bg-white rounded-[16px]`, inactive transparent. Height 32px (`h-8`), padding `px-3 py-1.5`. Text `text-h4 / leading-text-m / medium / text-primary`.

Stories: `FirstActive`, `SecondActive`, `AllStates`.

---

### AssetSelect — [src/components/molecules/AssetSelect/AssetSelect.tsx](src/components/molecules/AssetSelect/AssetSelect.tsx)

Story: `Molecules/AssetSelect` — [AssetSelect.stories.tsx](src/components/molecules/AssetSelect/AssetSelect.stories.tsx)

| Prop  | Values                                     |
|-------|--------------------------------------------|
| name  | string (token symbol)                      |
| icons | `React.ReactNode[]` (20×20 each)           |
| onClick | `() => void`                             |

Visual: transparent button, `text-h2 / leading-text-l / regular / text-primary`, caret (12×12) in `text-secondary`. No background.

Stories: `SingleChain`, `MultiChain`, `AllVariants`.

---

### ChainRow + ChainItem — [src/components/molecules/ChainRow/ChainRow.tsx](src/components/molecules/ChainRow/ChainRow.tsx)

Story: `Molecules/ChainRow` — [ChainRow.stories.tsx](src/components/molecules/ChainRow/ChainRow.stories.tsx)

**ChainItem**: 56×40 button (`w-14 h-10`), padding `py-2 px-4`, radius `corner-inner`. Icon 24×24 centered. Selected `bg-white/50`, default `bg-white/30`.

**ChainRow**: `flex gap-2` row of ChainItems.

| Prop        | Values                                                |
|-------------|-------------------------------------------------------|
| chains      | `{ id: string; icon: ReactNode }[]`                   |
| selectedId  | string                                                |
| onSelect    | `(id: string) => void`                                |

Stories: `Default`, `WithSelection`.

---

### InputField — [src/components/molecules/InputField/InputField.tsx](src/components/molecules/InputField/InputField.tsx)

Story: `Molecules/InputField` — [InputField.stories.tsx](src/components/molecules/InputField/InputField.stories.tsx)

Extends `React.InputHTMLAttributes<HTMLInputElement>` + optional `icon`.

Visual: `h-10 w-full`, radius `corner-inner`, `bg-white/50`, padding `pl-4 pr-3`. Text `text-h4 / leading-text-m / regular / text-primary`, placeholder `text-secondary`. Trailing icon in `text-secondary`.

Stories: `Empty`, `Filled`, `AllStates`.

---

### Stats + StatItem — [src/components/molecules/Stats/Stats.tsx](src/components/molecules/Stats/Stats.tsx)

Story: `Molecules/Stats` — [Stats.stories.tsx](src/components/molecules/Stats/Stats.stories.tsx)

**StatItem**: stack `flex-col gap-1`. Label row `flex gap-1`, label `text-h5 / leading-text-s / regular`, optional 12×12 icon. Value `text-h2 / leading-text-l / regular`. All `text-primary`.

**Stats**: `flex gap-10` row of StatItems.

| Prop  | Values                         |
|-------|--------------------------------|
| items | `StatItemProps[]`              |

Stories: `WithIcon`, `WithoutIcon`, `Multiple`.

---

## Organisms

*(empty — no components yet)*

---

## What the sync agent should be doing per component

For each artboard in Paper's Storybook page:

1. Read every text node's `fontSize`, `lineHeight`, `fontWeight`, `fontFamily` via `get_computed_styles`. Don't guess.
2. Read every container's `backgroundColor`, `borderRadius`, `padding`, `height`, `width`.
3. Map hex → semantic tokens (table in [CLAUDE.md](CLAUDE.md)).
4. Map px → `text-hN` + `leading-text-*` tokens (arbitrary `gf-leading-[Xpx]` if none).
5. Regenerate the `.tsx` with CVA variants matching the artboard rows/columns.
6. Regenerate the `.stories.tsx` with one story per variant × size × state.
7. Skip artboards tagged `[ADHOC]`.
8. Run `yarn tsc --noEmit` + `yarn lint`. Fail loud if either breaks.

If the sync finishes with "Unchanged: all" but you know you edited Paper, check:
- Paper desktop is actually running and the *Logical ink* file is open on the *Storybook* page.
- `claude mcp list` shows `paper` at user scope — not project scope (headless runs don't inherit project-scope MCPs reliably).
- The panel log shows `mcp__paper__get_basic_info` being called. If it shows "tool not available", the MCP isn't attached.
