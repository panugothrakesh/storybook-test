import type { Meta, StoryObj } from "@storybook/react";
import { StatColumn } from "./StatColumn";

const meta = {
  title: "Molecules/StatColumn",
  component: StatColumn,
  tags: ["autodocs"],
} satisfies Meta<typeof StatColumn>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    items: [
      { label: "24H HIGH", value: "$98,210" },
      { label: "24H LOW", value: "$96,140" },
      { label: "24H VOL", value: "$2.4B" },
      { label: "MKT CAP", value: "$1.92T" },
    ],
  },
};
