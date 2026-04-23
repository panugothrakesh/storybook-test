import type { Meta, StoryObj } from "@storybook/react";
import { NavBar } from "./NavBar";

const meta = {
  title: "Organisms/NavBar",
  component: NavBar,
  tags: ["autodocs"],
} satisfies Meta<typeof NavBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    brandName: "Garden",
    links: [
      { label: "Portfolio", active: true },
      { label: "Trade" },
    ],
    primaryAction: { label: "Deposit" },
    walletAddress: "0x4f3a...8c2d",
  },
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (danger): `gf-px-[14px]` — 14px is not a multiple of 4; nearest on-grid: 16px", severity: "danger", source: "lint" } },
};

export const Disconnected: Story = {
  args: {
    brandName: "Garden",
    links: [
      { label: "Portfolio" },
      { label: "Trade", active: true },
    ],
    primaryAction: { label: "Connect" },
  },
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (danger): `gf-px-[14px]` — 14px is not a multiple of 4; nearest on-grid: 16px", severity: "danger", source: "lint" } },
};
