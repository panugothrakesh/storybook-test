import type { Meta, StoryObj } from "@storybook/react";
import { AssetSelect } from "./AssetSelect";

const BtcIcon = () => (
  <div className="gf-w-5 gf-h-5 gf-rounded-full gf-bg-[#F7931A]" />
);

const WbtcIcon = () => (
  <div className="gf-w-5 gf-h-5 gf-rounded-full gf-bg-[#473C75] gf-border gf-border-[#F7931A]" />
);

const EthIcon = () => (
  <div className="gf-w-5 gf-h-5 gf-rounded-full gf-bg-[#627EEA]" />
);

const meta = {
  title: "Molecules/AssetSelect",
  component: AssetSelect,
  tags: ["autodocs"],
} satisfies Meta<typeof AssetSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SingleChain: Story = {
  args: {
    name: "BTC",
    icons: [<BtcIcon key="btc" />],
  },
};

export const MultiChain: Story = {
  args: {
    name: "WBTC",
    icons: [<WbtcIcon key="wbtc" />, <EthIcon key="eth" />],
  },
};

export const AllVariants: Story = {
  args: { name: "BTC" },
  render: () => (
    <div className="gf-flex gf-flex-col gf-gap-4">
      <AssetSelect name="BTC" icons={[<BtcIcon key="btc" />]} />
      <AssetSelect name="WBTC" icons={[<WbtcIcon key="wbtc" />, <EthIcon key="eth" />]} />
    </div>
  ),
};
