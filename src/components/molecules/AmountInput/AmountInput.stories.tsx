import type { Meta, StoryObj } from "@storybook/react";
import { AmountInput } from "./AmountInput";

const meta = {
  title: "Molecules/AmountInput",
  component: AmountInput,
  tags: ["autodocs"],
} satisfies Meta<typeof AmountInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    label: "YOU PAY",
    balance: "Balance: 11,751 USDC",
    value: "1,000.00",
    tokenSymbol: "USDC",
  },
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (danger): raw hex #908AAD — use token `s-text-secondary`", severity: "danger", source: "lint" } },
};

export const Empty: Story = {
  args: {
    label: "YOU PAY",
    balance: "Balance: 11,751 USDC",
    value: "",
    tokenSymbol: "USDC",
  },
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (danger): raw hex #908AAD — use token `s-text-secondary`", severity: "danger", source: "lint" } },
};
