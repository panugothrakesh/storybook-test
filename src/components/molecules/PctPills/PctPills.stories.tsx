import type { Meta, StoryObj } from "@storybook/react";
import { PctPills } from "./PctPills";

const meta = {
  title: "Molecules/PctPills",
  component: PctPills,
  tags: ["autodocs"],
} satisfies Meta<typeof PctPills>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    options: ["25%", "50%", "75%", "Max"],
  },
};

export const WithSelected: Story = {
  args: {
    options: ["25%", "50%", "75%", "Max"],
    selectedIndex: 2,
  },
};
