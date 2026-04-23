import type { Meta, StoryObj } from "@storybook/react";
import { SummaryBlock } from "./SummaryBlock";

const meta = {
  title: "Molecules/SummaryBlock",
  component: SummaryBlock,
  tags: ["autodocs"],
} satisfies Meta<typeof SummaryBlock>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    rows: [
      { label: "Rate", value: "1 BTC = 97,420 USDC" },
      { label: "Fee (0.1%)", value: "$1.00" },
      { label: "Network", value: "Ethereum" },
    ],
  },
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (danger): `gf-py-[14px]` — 14px is not a multiple of 4; nearest on-grid: 16px", severity: "danger", source: "lint" } },
};
