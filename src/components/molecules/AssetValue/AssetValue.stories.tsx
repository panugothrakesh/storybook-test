import type { Meta, StoryObj } from "@storybook/react";
import { AssetValue } from "./AssetValue";

const WbtcIcon = () => (
  <div className="gf-w-5 gf-h-5 gf-rounded-full gf-bg-[#473C75] gf-border gf-border-[#F7931A]" />
);
const EthIcon = () => (
  <div className="gf-w-5 gf-h-5 gf-rounded-full gf-bg-[#627EEA]" />
);

const meta = {
  title: "Molecules/AssetValue",
  component: AssetValue,
  tags: ["autodocs"],
} satisfies Meta<typeof AssetValue>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    value: "0.06212967",
    icons: [<WbtcIcon key="wbtc" />, <EthIcon key="eth" />],
    variant: "primary",
  },
};

export const Secondary: Story = {
  args: {
    value: "0.06212967",
    icons: [<WbtcIcon key="wbtc" />, <EthIcon key="eth" />],
    variant: "secondary",
  },
};

export const AllVariants: Story = {
  args: { value: "0.06212967" },
  render: () => (
    <div className="gf-flex gf-flex-col gf-gap-4">
      <AssetValue value="0.06212967" variant="primary" icons={[<WbtcIcon key="w" />, <EthIcon key="e" />]} />
      <AssetValue value="0.06212967" variant="secondary" icons={[<WbtcIcon key="w" />, <EthIcon key="e" />]} />
    </div>
  ),
};
