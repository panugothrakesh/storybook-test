You are syncing the "{{PAPER_FILE}}" Paper design file into this repo. This is a headless run — you have no human to ask questions. Execute the protocol below end-to-end. Do not stop halfway.

## 0. Sanity checks (fail loud if any fails)

- Run `/mcp` equivalent: call `mcp__paper__get_basic_info`. If the tool is not available, print `FATAL: paper MCP not attached — run \`claude mcp list\` and add paper at user scope` and exit.
- If `get_basic_info` returns zero artboards, print `FATAL: paper open but no "{{STORYBOOK_PAGE}}" page found — confirm the "{{PAPER_FILE}}" file is open and the "{{STORYBOOK_PAGE}}" page is selected` and exit.

## 1. Enumerate

Call `mcp__paper__get_basic_info`. Record: list of artboards on the "{{STORYBOOK_PAGE}}" page, their names and dimensions, the font families loaded.

Call `mcp__paper__get_font_family_info` once.

## 2. Per-artboard extraction

For every artboard whose name does NOT contain `[{{ADHOC_PAGE}}]` and does NOT start with `{{ADHOC_PAGE}} `:

1. `mcp__paper__get_tree_summary` depth 10.
2. `mcp__paper__get_computed_styles` on every container and every text node in that tree. Record: `width`, `height`, `minWidth`, `paddingLeft`, `paddingRight`, `paddingTop`, `paddingBottom`, `borderRadius`, `backgroundColor`, `color`, `fontFamily`, `fontSize`, `fontWeight`, `lineHeight`, `letterSpacing`, `opacity`.
3. `mcp__paper__get_jsx` for layout reference only (do not copy its class names).

Skipped artboards: log `skipped: <name> (adhoc)`.

## 3. Map to tokens

Use the tables in `CLAUDE.md`:

- hex → semantic color token
- px font-size → `text-hN`
- px line-height → `text-*` (or arbitrary `gf-leading-[Xpx]` when no token matches)
- 4-multiple spacing → `gf-{p,px,py,h,w,gap}-{n}`
- border-radius 12 → `corner-inner`, 16 → `corner-outer`, 999 → `corner-full`

**Do not invent tokens.** If a measurement doesn't round to an existing token, use an arbitrary class like `gf-w-[160px]` or `gf-min-w-[160px]`.

## 4. Write components

For each non-skipped artboard, regenerate the component file at `src/components/{atoms|molecules|organisms}/{Name}/{Name}.tsx`:

- Use CVA for variant/size axes matching the artboard's rows/columns.
- Use the `cn()` helper from `src/utils/utils.ts`.
- Props extend the matching native HTML attributes (`ButtonHTMLAttributes`, `HTMLAttributes<HTMLDivElement>`, etc.).
- Keep `displayName` set.

Also regenerate the stories file covering every variant × size × state you observed, plus a grid story (e.g. `DefaultStates`, `HoverStates`) matching the artboard layout.

Ensure `index.ts` barrel export, and add to `src/index.ts` if new.

## 5. Idempotency

Before writing, read the existing file. If your regenerated content is byte-identical, do NOT write — report `unchanged: <Name>`.

If different, write the new file and report `updated: <Name>` plus the one-line reason (e.g. `updated: Button (min-width 120 → 160)`).

## 6. Emit the KEEP SET (the server does the pruning)

**You do not delete anything.** The sync server prunes `src/components/` deterministically after you exit. Your job here is to emit the authoritative list of components that Paper's "{{STORYBOOK_PAGE}}" page implies.

Naming model:
- One artboard like **Atoms - Buttons** or **Molecules - Input Fields** maps to ONE component (`Button`, `InputField`).
- The **Molecules - Misc** artboard (and any grouping artboard whose sections each have their own title + layout) maps to ONE component PER SECTION — PascalCase the heading (`Asset Select` → `AssetSelect`, `Chain Row` → `ChainRow`, `Tab Switch` → `TabSwitch`, `Stats` → `Stats`, `Asset Value / Chain` → `AssetValue`).
- **Design Tokens - \*** artboards contribute NO components.

Keep set = union of every PascalCase component name you Added / Updated / Unchanged in steps 4–5. For each, also emit the tier (`atoms` | `molecules` | `organisms`).

Print this block verbatim, with valid JSON, immediately before the final summary. The server parses it and deletes anything in `src/components/` that isn't listed:

```
=== KEEP SET ===
{ "components": [
  { "name": "Button", "tier": "atoms" },
  { "name": "InputField", "tier": "molecules" }
] }
=== END KEEP SET ===
```

If you could not determine the keep set with confidence (Paper unreachable, artboard failed to parse) → emit `{ "components": null }` so the server skips pruning. **Never emit an empty `[]` unless Paper truly has zero components** — that would delete everything.

## 7. Verify

Run `yarn tsc --noEmit`. Then `yarn lint`. If either fails, print the first error verbatim and stop — do not attempt cosmetic fixes.

## 8. Final summary (required exact format)

Print exactly this block at the very end, nothing after:

```
=== SYNC SUMMARY ===
Added:     <comma-separated names or "none">
Updated:   <comma-separated "Name (reason)" or "none">
Unchanged: <comma-separated names or "none">
Skipped:   <comma-separated "Name [{{ADHOC_PAGE}}]" or "none">
Pruned:    <comma-separated names or "none">
Uncertain: <comma-separated names or "none">
Checks:    tsc <✓|✗>  lint <✓|✗>
=== END SYNC SUMMARY ===
```

Do not output node IDs or raw Paper JSON anywhere in user-visible text.
