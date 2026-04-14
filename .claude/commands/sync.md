---
description: Sync components from Paper design canvas into Storybook
---

Sync the components from the **Storybook** page of the **Logical ink** Paper file into this repository, following the Paper → Storybook Sync Protocol in CLAUDE.md.

Execute the full protocol:

1. Call `mcp__paper__get_basic_info` to list artboards on the Storybook page — each artboard is one component.
2. For each artboard, call `mcp__paper__get_tree_summary` (depth 10) to map variants/sizes/states.
3. For every text node and container, call `mcp__paper__get_computed_styles` — never guess font size, line-height, weight, color, radius, padding, or height. Read them.
4. Call `mcp__paper__get_jsx` for reference layout only.
5. Map raw hex → semantic tokens using the table in CLAUDE.md. Map font sizes to `text-hN` tokens and line-heights to `text-*` tokens (or arbitrary `gf-leading-[Xpx]` when no token matches).
6. For each component:
   - Write / update `src/components/{atoms|molecules|organisms}/{Name}/{Name}.tsx` using CVA + `cn()`.
   - Write / update `{Name}.stories.tsx` covering every variant × size × state observed on the artboard.
   - Ensure `index.ts` barrel export exists.
   - If new, add the export to `src/index.ts`.
7. Run `yarn tsc --noEmit` and `yarn lint` — fix any issues before finishing.
8. Call `mcp__paper__finish_working_on_nodes` when done.

Rules:
- Only touch files under `src/components/**`, `src/index.ts`, and generated stories. Do not modify design tokens, Tailwind config, or unrelated code.
- Never output raw Paper node IDs in user-facing text.
- If an artboard has no meaningful change vs. the existing component file, skip writing it (idempotent).
- Report a concise summary at the end: components added, updated, unchanged.
