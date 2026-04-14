import type { Meta, StoryObj } from "@storybook/react";
import { Stats } from "./Stats";

const InfoIcon = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
    <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1"/>
    <path d="M6 5.5V8.5M6 3.5V4" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/>
  </svg>
);

const meta = {
  title: "Molecules/Stats",
  component: Stats,
  tags: ["autodocs"],
} satisfies Meta<typeof Stats>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithIcon: Story = {
  args: {
    items: [
      { label: "APY", value: "72 %", icon: <InfoIcon /> },
    ],
  },
};

export const WithoutIcon: Story = {
  args: {
    items: [
      { label: "APY", value: "72 %" },
    ],
  },
};

export const Multiple: Story = {
  args: {
    items: [
      { label: "APY", value: "72 %", icon: <InfoIcon /> },
      { label: "APY", value: "72 %" },
    ],
  },
};
