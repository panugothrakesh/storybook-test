import type { Meta, StoryObj } from "@storybook/react";
import { SideBadge } from "./SideBadge";

const meta = {
  title: "Molecules/SideBadge",
  component: SideBadge,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: ["buy", "sell", "open", "partial"],
    },
  },
} satisfies Meta<typeof SideBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Buy: Story = {
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (danger): `gf-px-[10px]` — 10px is not a multiple of 4; nearest on-grid: 12px (+1 more)", severity: "danger", source: "lint" } },
  args: { variant: "buy", children: "Buy" },
};

export const Sell: Story = {
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (danger): `gf-px-[10px]` — 10px is not a multiple of 4; nearest on-grid: 12px (+1 more)", severity: "danger", source: "lint" } },
  args: { variant: "sell", children: "Sell" },
};

export const Open: Story = {
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (danger): `gf-px-[10px]` — 10px is not a multiple of 4; nearest on-grid: 12px (+1 more)", severity: "danger", source: "lint" } },
  args: { variant: "open", children: "Open" },
};

export const Partial: Story = {
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (danger): `gf-px-[10px]` — 10px is not a multiple of 4; nearest on-grid: 12px (+1 more)", severity: "danger", source: "lint" } },
  args: { variant: "partial", children: "Partial" },
};

export const AllVariants: Story = {
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (danger): `gf-px-[10px]` — 10px is not a multiple of 4; nearest on-grid: 12px (+1 more)", severity: "danger", source: "lint" } },
  render: () => (
    <div className="gf-flex gf-gap-2">
      <SideBadge variant="buy">Buy</SideBadge>
      <SideBadge variant="sell">Sell</SideBadge>
      <SideBadge variant="open">Open</SideBadge>
      <SideBadge variant="partial">Partial</SideBadge>
    </div>
  ),
};
