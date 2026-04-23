You are pushing flagged Storybook stories to the **"{{ADHOC_PAGE}}"** page in the "{{PAPER_FILE}}" Paper file so the designer can edit them.

This is a headless run — you have no human to ask. Execute end-to-end.

## 0. Sanity checks (fail loud)

- Call `mcp__paper__get_basic_info`. If the tool is missing, print `FATAL: paper MCP not attached — run \`claude mcp list\` and add paper at user scope` and exit.
- Scan the pages listed in `get_basic_info`. If no page is named exactly `{{ADHOC_PAGE}}`, print `FATAL: no "{{ADHOC_PAGE}}" page in the "{{PAPER_FILE}}" file — create one (or rename existing) then retry` and exit.
- The push target is the "{{ADHOC_PAGE}}" page, **not** the "{{STORYBOOK_PAGE}}" page.

## 1. Targets

The target list is injected at the end of this prompt after `---`. Each entry has:
- `id` — canonical Storybook story ID (used only for logging)
- `component`, `storyExport` — identifies which story to render
- `artboardName` — the exact artboard name to use on the "{{ADHOC_PAGE}}" page
- `file` — path to the story's `.stories.tsx` (read this for args)
- `note` — human-readable reason for the flag, if any
- `severity` — `""` | `"warn"` | `"danger"`
- `source` — `""` | `"user"` | `"lint"` (where the flag came from)
- `violations` — list of `{rule, severity, message, actual, expected, file, line}` when `source === "lint"` (empty otherwise)

Also call `mcp__paper__get_font_family_info` once so your writes use a loaded family.

## 2. Reading the source story

For each target:

1. Read the story file at `file`. Locate `export const <storyExport>` and extract its `args` object.
2. Read the component source next to it (same directory, `<Component>.tsx`) to understand how args become HTML + classes.
3. Build the rendered HTML as it would appear in Storybook. Map Tailwind tokens used in the component to inline styles so Paper renders them correctly even without the Tailwind runtime:
   - `gf-text-text-h3` → `font-size: 16px`
   - `gf-leading-text-m` → `line-height: 20px`
   - `gf-font-medium` → `font-weight: 570`
   - Color tokens: see the table in `CLAUDE.md` §Colors (e.g. `s-action-primary` → `#FC79C1`)
   - Spacing tokens: `n` → `n*4px`
   - Corner radius: `corner-inner` 12px, `corner-outer` 16px, `corner-full` 999px
4. If the component has conditional branches (disabled, hover, etc.), honour the args.
5. The `note` (if present) is for YOUR reference only — do not render it into the artboard.

Absolute truth source: never guess sizes or colors from screenshots. Read the component and token tables.

## 3. Writing to Paper

For each target artboard, the content layout is **two stacked sections**:

1. **Top — "Why it's here" annotation** (skip this block only if `note` is empty AND `severity` is empty).
   - A banner at the top of the artboard so the designer immediately sees why the artboard arrived on the "{{ADHOC_PAGE}}" page.
   - Layout: a horizontal bar with a left-aligned severity pill (`DANGER` in `#FF005C`, `WARN` in `#F59E0B`, `REVIEW` when source is `user`).
   - To its right, the `note` as a single paragraph.
   - When `source === "lint"`, render the full `violations` list below the pill: one row per violation showing `rule`, `message`, and `actual → expected`. Use 12px text, line-height 16px, `#473C75` for text, `#FFFFFF` background, 12px padding, 12px border-radius.
   - Make this banner full-width of the artboard and about 72px tall (grows for multi-line content). Visually it must look like a callout, not like part of the component being reviewed.

2. **Bottom — the actual component render** (always present). Padded 24px around it so it doesn't touch the annotation banner above.

For the artboard itself:

1. Check whether an artboard with `artboardName` already exists on the "{{ADHOC_PAGE}}" page (from `get_basic_info`).
2. If it exists: overwrite its contents.
   - Use `mcp__paper__get_tree_summary` on the artboard, then `mcp__paper__delete_nodes` on its children, then `mcp__paper__write_html` with the two-section HTML from above.
3. If it does not exist: call `mcp__paper__create_artboard` with:
   - `name: artboardName`
   - placed on the "{{ADHOC_PAGE}}" page
   - width 1200, height that fits both sections (annotation ~72px + 48px padding + component content)
   Then `mcp__paper__write_html` with the two-section HTML.
4. After writing, call `mcp__paper__finish_working_on_nodes` for that artboard.
5. Verify with `mcp__paper__get_screenshot`. If content clips, call `mcp__paper__update_styles` to set the overflowing dimension to `fit-content`.

## 4. Report

Print this exact block at the end, nothing after:

```
=== PUSH SUMMARY ===
Created:   <comma-separated artboard names or "none">
Updated:   <comma-separated artboard names or "none">
Skipped:   <comma-separated "name (reason)" or "none">
Errors:    <comma-separated "name (error)" or "none">
=== END PUSH SUMMARY ===
```

Do not leak node IDs in user-visible text.
