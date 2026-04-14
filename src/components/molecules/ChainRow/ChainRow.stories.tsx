import type { Meta, StoryObj } from "@storybook/react";
import { ChainRow } from "./ChainRow";

const chainIcons = [
  { id: "btc", icon: <div className="gf-w-6 gf-h-6 gf-rounded-full gf-bg-[#F7931A]" /> },
  { id: "eth", icon: <div className="gf-w-6 gf-h-6 gf-rounded-full gf-bg-[#627EEA]" /> },
  { id: "arb", icon: <div className="gf-w-6 gf-h-6 gf-rounded-full gf-bg-[#1B2236]" /> },
  { id: "avax", icon: <div className="gf-w-6 gf-h-6 gf-rounded-full gf-bg-[#E4EBF2]" /> },
  { id: "bnb", icon: <div className="gf-w-6 gf-h-6 gf-rounded-full gf-bg-[#3CC8A5]" /> },
  { id: "op", icon: <div className="gf-w-6 gf-h-6 gf-rounded-full gf-bg-[#FF0420]" /> },
];

const meta = {
  title: "Molecules/ChainRow",
  component: ChainRow,
  tags: ["autodocs"],
} satisfies Meta<typeof ChainRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    chains: chainIcons,
  },
};

export const WithSelection: Story = {
  args: {
    chains: chainIcons,
    selectedId: "eth",
  },
};
