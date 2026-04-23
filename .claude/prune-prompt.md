You are computing the canonical KEEP SET for the `src/components/` tree in this repo. You will NOT write any code. You will NOT delete anything. Your only job: inspect the "{{PAPER_FILE}}" Paper file and emit a machine-readable list of components that SHOULD exist, so the sync server can prune anything else.

This is a headless run.

## 0. Sanity checks

- Call `mcp__paper__get_basic_info`. If the tool is missing, print `FATAL: paper MCP not attached` and exit.
- If the current page is not the "{{STORYBOOK_PAGE}}" page, print `FATAL: Paper is not on the "{{STORYBOOK_PAGE}}" page` and exit.

## 1. Enumerate

Call `mcp__paper__get_basic_info` once. Record the full artboard list.

For any artboard that is NOT a design-tokens / reference artboard AND whose name does NOT contain `[{{ADHOC_PAGE}}]` and does NOT start with `{{ADHOC_PAGE}} `, you need to enumerate the sections inside.

Call `mcp__paper__get_tree_summary` at `depth: 4` on each such artboard. For grouping artboards (like "Molecules - Misc") you'll see several labelled child frames — each titled section is a component.

## 2. Naming

- Artboard name like `Atoms - Buttons` → ONE component: `Button` (tier `atoms`). Drop the tier-prefix, singularise if obvious.
- Artboard name like `Molecules - Input Fields` → ONE component: `InputField` (tier `molecules`).
- A grouping artboard like `Molecules - Misc` → ONE component per section. PascalCase the section heading, drop spaces and punctuation: `Asset Select` → `AssetSelect`, `Chain Row` → `ChainRow`, `Tab Switch` → `TabSwitch`, `Asset Value / Chain` → `AssetValue`, `Stats` → `Stats`.
- `Design Tokens - *` artboards contribute NO components.

Tier is determined by the artboard name prefix (`Atoms - *` → `atoms`, `Molecules - *` → `molecules`, `Organisms - *` → `organisms`).

## 3. Emit

Print exactly this block, then exit:

```
=== KEEP SET ===
{ "components": [
  { "name": "Button", "tier": "atoms" },
  { "name": "InputField", "tier": "molecules" }
] }
=== END KEEP SET ===
```

Replace the example entries with the real list you computed.

If you could not determine the set confidently — Paper unreachable, parsing failed — emit `{ "components": null }` instead so the server skips pruning. **Never emit an empty array unless Paper really has zero components** (that would delete everything).
