import type { Meta, StoryObj } from "@storybook/react";
import { AssetRow } from "./AssetRow";

const meta = {
  title: "Molecules/AssetRow",
  component: AssetRow,
  tags: ["autodocs"],
} satisfies Meta<typeof AssetRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    name: "Bitcoin",
    balance: "0.532 BTC",
    price: "$97,420",
    change: "+1.2%",
    total: "$51,840",
    changePositive: true,
  },
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (danger): `gf-py-[14px]` — 14px is not a multiple of 4; nearest on-grid: 16px (+1 more)", severity: "danger", source: "lint" } },
};

export const Negative: Story = {
  args: {
    name: "Ethereum",
    balance: "4.2 ETH",
    price: "$3,210",
    change: "-2.4%",
    total: "$13,482",
    changePositive: false,
  },
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (danger): `gf-py-[14px]` — 14px is not a multiple of 4; nearest on-grid: 16px (+1 more)", severity: "danger", source: "lint" } },
};
