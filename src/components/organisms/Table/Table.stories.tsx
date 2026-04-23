import type { Meta, StoryObj } from "@storybook/react";
import { Table } from "./Table";

const columns = [
  { key: "asset", header: "Asset", width: "gf-w-24" },
  { key: "amount", header: "Amount", width: "gf-w-30" },
  { key: "status", header: "Status", width: "gf-w-24" },
  { key: "txHash", header: "Tx hash", grow: true },
];

const sampleRows = [
  { asset: "BTC", amount: "0.06212967", status: "completed" as const, txHash: "1tbq0e...4xqX" },
  { asset: "WBTC", amount: "0.14820014", status: "in-progress" as const, txHash: "9kac4r...m2Lp" },
  { asset: "ETH", amount: "1.02041900", status: "expired" as const, txHash: "0x3fd7...bC12" },
  { asset: "SOL", amount: "12.45012080", status: "completed" as const, txHash: "5RtAb2...yQ9n" },
];

const meta = {
  title: "Organisms/Table",
  component: Table,
  tags: ["autodocs"],
} satisfies Meta<typeof Table>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Large: Story = {
  args: {
    columns,
    rows: sampleRows,
    statusKey: "status",
  },
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (warn): line-height 18px is off-scale (button md's 18px is an allowed exception — otherwise fix this)", severity: "warn", source: "lint" } },
};

export const SingleRow: Story = {
  args: {
    columns,
    rows: [sampleRows[0]],
    statusKey: "status",
  },
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (warn): line-height 18px is off-scale (button md's 18px is an allowed exception — otherwise fix this)", severity: "warn", source: "lint" } },
};
