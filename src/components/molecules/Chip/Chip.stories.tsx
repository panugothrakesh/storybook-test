import type { Meta, StoryObj } from "@storybook/react";
import { Chip } from "./Chip";

const CircleIcon20 = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="10" cy="10" r="8.5" stroke="#908AAD" strokeWidth="1.5" />
  </svg>
);

const CircleIcon12 = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="6" cy="6" r="4.5" stroke="#908AAD" strokeWidth="1.5" />
  </svg>
);

const meta = {
  title: "Molecules/Chip",
  component: Chip,
  tags: ["autodocs"],
  argTypes: {
    size: {
      control: "select",
      options: ["default", "sm"],
    },
    iconPosition: {
      control: "select",
      options: ["none", "left", "right", "both", "icon-only"],
    },
  },
} satisfies Meta<typeof Chip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TextOnly: Story = {
  args: {
    label: "250 SEED",
    size: "default",
  },
};

export const IconLeft: Story = {
  args: {
    label: "250 SEED",
    size: "default",
    iconLeft: <CircleIcon20 />,
    iconPosition: "left",
  },
};

export const IconRight: Story = {
  args: {
    label: "250 SEED",
    size: "default",
    iconRight: <CircleIcon20 />,
    iconPosition: "right",
  },
};

export const IconBoth: Story = {
  args: {
    label: "250 SEED",
    size: "default",
    iconLeft: <CircleIcon20 />,
    iconRight: <CircleIcon20 />,
    iconPosition: "both",
  },
};

export const IconOnly: Story = {
  args: {
    size: "default",
    iconLeft: <CircleIcon20 />,
    iconPosition: "icon-only",
  },
};

export const SmallTextOnly: Story = {
  args: {
    label: "250 SEED",
    size: "sm",
  },
};

export const SmallIconLeft: Story = {
  args: {
    label: "250 SEED",
    size: "sm",
    iconLeft: <CircleIcon12 />,
    iconPosition: "left",
  },
};

export const Default32px: Story = {
  render: () => (
    <div className="gf-flex gf-items-center gf-flex-wrap gf-gap-4">
      <Chip label="250 SEED" size="default" />
      <Chip label=" 250 SEED " size="default" iconLeft={<CircleIcon20 />} iconPosition="left" />
      <Chip label=" 250 SEED " size="default" iconRight={<CircleIcon20 />} iconPosition="right" />
      <Chip label=" 250 SEED " size="default" iconLeft={<CircleIcon20 />} iconRight={<CircleIcon20 />} iconPosition="both" />
      <Chip size="default" iconLeft={<CircleIcon20 />} iconPosition="icon-only" />
    </div>
  ),
};

export const Small24px: Story = {
  render: () => (
    <div className="gf-flex gf-items-center gf-flex-wrap gf-gap-3">
      <Chip label="250 SEED" size="sm" />
      <Chip label=" 250 SEED " size="sm" iconLeft={<CircleIcon12 />} iconPosition="left" />
      <Chip label=" 250 SEED " size="sm" iconRight={<CircleIcon12 />} iconPosition="right" />
      <Chip label=" 250 SEED " size="sm" iconLeft={<CircleIcon12 />} iconRight={<CircleIcon12 />} iconPosition="both" />
      <Chip size="sm" iconLeft={<CircleIcon12 />} iconPosition="icon-only" />
    </div>
  ),
};
