import type { Meta, StoryObj } from "@storybook/react";
import { TabSwitch } from "./TabSwitch";

const meta = {
  title: "Molecules/TabSwitch",
  component: TabSwitch,
  tags: ["autodocs"],
} satisfies Meta<typeof TabSwitch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FirstActive: Story = {
  args: {
    tabs: ["Garden pass", "Custom"],
    defaultIndex: 0,
  },
};

export const SecondActive: Story = {
  args: {
    tabs: ["Garden pass", "Custom"],
    defaultIndex: 1,
  },
};

export const AllStates: Story = {
  args: { tabs: ["Garden pass", "Custom"] },
  render: () => (
    <div className="gf-flex gf-flex-col gf-gap-4">
      <TabSwitch tabs={["Garden pass", "Custom"]} defaultIndex={0} />
      <TabSwitch tabs={["Garden pass", "Custom"]} defaultIndex={1} />
    </div>
  ),
};
