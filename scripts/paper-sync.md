# Paper → Storybook Sync Protocol

This document defines the convention for syncing components from Paper (design tool) to this Storybook repo.

## How it works

1. Open the **"Storybook"** page in the Paper file **"Logical ink"**
2. Each **artboard** on that page = one component (e.g., "Buttons", "Checkbox", "Modal")
3. Ask Claude to "fetch and update storybook" or "sync from Paper"
4. Claude will:
   - Call `get_basic_info` to list all artboards on the Storybook page
   - For each artboard, call `get_tree_summary` to understand the variant structure
   - Call `get_jsx` and `get_computed_styles` to extract exact design specs
   - Map raw colors to garden-book semantic tokens (`s-action-primary`, etc.)
   - Generate/update the component with CVA variants in `src/components/`
   - Generate/update the `.stories.tsx` file
   - Update `src/index.ts` barrel export

## Conventions

### Artboard → Component mapping
- Artboard name = Component name (e.g., "Buttons" → `Button.tsx`)
- Rows in the artboard = variants (Primary, Secondary, Tertiary, Disabled)
- Columns = sizes (sm, md, lg)
- Extra items = states (Hover)

### Color mapping (raw → semantic token)
| Raw hex    | Semantic token             | CSS variable                                  |
|------------|----------------------------|-----------------------------------------------|
| `#FC79C1`  | `s-action-primary`         | `--semantic-tokens-colors-action-primary`      |
| `#FF65BA`  | `s-action-primary-hover`   | `--semantic-tokens-colors-action-primary-hover` |
| `#473C75`  | `s-action-secondary`       | `--semantic-tokens-colors-action-secondary`    |
| `#402E8E`  | `s-action-secondary-hover` | `--semantic-tokens-colors-action-secondary-hover` |
| `#FFC4E4`  | `s-action-tertiary`        | `--semantic-tokens-colors-action-tertiary`     |
| `#908AAD`  | `s-text-secondary`         | `--semantic-tokens-colors-text-secondary`      |
| `#FFFFFF`  | `s-background-white`       | `--semantic-tokens-colors-background-white`    |
| `#E4EBF2`  | `s-background-base`        | `--semantic-tokens-colors-background-base`     |

### Size mapping
| Size | Height | Border radius      | Font size  |
|------|--------|--------------------|------------|
| sm   | 36px   | `corner-inner` 12px | `text-h4`  |
| md   | 40px   | `corner-inner` 12px | `text-h3`  |
| lg   | 48px   | `corner-outer` 16px | `text-h2`  |

### File structure per component
```
src/components/atoms/ComponentName/
├── ComponentName.tsx        # React component with CVA
├── ComponentName.stories.tsx # Storybook stories
└── index.ts                 # Barrel export
```

## Adding a new component in Paper

1. Create a new artboard on the "Storybook" page
2. Name it after the component (e.g., "Checkbox")
3. Layout rows = variants, columns = sizes/states
4. Use the design tokens from the token system
5. Ask Claude to sync
