You are pulling designer edits from the **"{{ADHOC_PAGE}}"** page in the "{{PAPER_FILE}}" Paper file back into Storybook stories.

This is a headless run — execute end-to-end.

## 0. Sanity checks (fail loud)

- Call `mcp__paper__get_basic_info`. If paper MCP is missing, print `FATAL: paper MCP not attached` and exit.
- If there is no page named exactly `{{ADHOC_PAGE}}`, print `FATAL: no "{{ADHOC_PAGE}}" page in the "{{PAPER_FILE}}" file` and exit.

## 1. Targets

The target list is injected at the end of this prompt after `---`. Each entry is a story that is *expected* to have a matching artboard on the "{{ADHOC_PAGE}}" page (matched on name `expectedArtboardName`). If the list is empty, process every artboard on the "{{ADHOC_PAGE}}" page that you can map back to an existing story.

## 2. Per-artboard extraction ("{{ADHOC_PAGE}}" page only)

For each matched artboard on the "{{ADHOC_PAGE}}" page:

1. `mcp__paper__get_tree_summary` depth 10.
2. `mcp__paper__get_computed_styles` on every container and text node. Record: width, height, minWidth, paddingLeft/Right/Top/Bottom, borderRadius, backgroundColor, color, fontFamily, fontSize, fontWeight, lineHeight, letterSpacing, opacity.
3. `mcp__paper__get_jsx` for layout reference only — do NOT copy its class names verbatim.

## 3. Map to tokens

Use the tables in `CLAUDE.md`:
- hex → semantic color token
- px font-size → `text-hN`
- px line-height → `text-*` (or arbitrary `gf-leading-[Xpx]`)
- 4-multiple spacing → `gf-{p,px,py,h,w,gap}-{n}`
- border-radius 12 → `corner-inner`, 16 → `corner-outer`, 999 → `corner-full`

Never invent tokens. Use arbitrary classes (`gf-w-[160px]`) when no token matches.

## 4. Update the story (not the component)

For each artboard mapped to a story:

1. Read the existing story file at `file`.
2. Update the `args` of the `<storyExport>` export to reflect the designer's change. Only update args — do NOT touch other stories in the same file.
3. If the change cannot be captured by existing args (e.g. a new variant, a structural change), then also modify the component source at `src/components/.../<Component>.tsx` to add the new variant to the CVA config, and update the story args accordingly.
4. **Keep the `adhoc` tag** — the user approves on the Storybook side by clicking "Approve" in the panel, which removes the tag. Your job here is only to land the designer's edits.
5. Idempotency: if the regenerated file would be byte-identical to what's already on disk, do NOT write. Report `unchanged: <storyId>`.

## 5. Verify

Run `yarn tsc --noEmit`. Then `yarn lint`. If either fails, print the first error verbatim and stop.

## 6. Report

Print this exact block at the end, nothing after:

```
=== PULL SUMMARY ===
Updated:   <comma-separated "storyId (what changed)" or "none">
Unchanged: <comma-separated storyIds or "none">
Missing:   <comma-separated "storyId (no artboard on "{{ADHOC_PAGE}}" page)" or "none">
Errors:    <comma-separated "storyId (error)" or "none">
Checks:    tsc <✓|✗>  lint <✓|✗>
=== END PULL SUMMARY ===
```

Do not leak node IDs in user-visible text.
