import type { Meta, StoryObj } from "@storybook/react";
import { SegmentedControl } from "./SegmentedControl";

const meta = {
  title: "Molecules/SegmentedControl",
  component: SegmentedControl,
  tags: ["autodocs"],
  argTypes: {
    activeColor: {
      control: "select",
      options: ["default", "success"],
    },
  },
} satisfies Meta<typeof SegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

export const MarketLimit: Story = {
  args: {
    options: [
      { label: "Market", value: "market" },
      { label: "Limit", value: "limit" },
    ],
    defaultValue: "market",
    activeColor: "default",
  },
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (danger): border-radius 10px is off-scale", severity: "danger", source: "lint" } },
};

export const BuySell: Story = {
  args: {
    options: [
      { label: "Buy", value: "buy" },
      { label: "Sell", value: "sell" },
    ],
    defaultValue: "buy",
    activeColor: "success",
  },
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (danger): border-radius 10px is off-scale", severity: "danger", source: "lint" } },
};
