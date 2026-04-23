import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "./Button";

const meta = {
  title: "Atoms/Button",
  component: Button,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: ["primary", "secondary", "tertiary", "disabled"],
    },
    size: {
      control: "select",
      options: ["sm", "md", "lg"],
    },
    disabled: {
      control: "boolean",
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    variant: "primary",
    size: "md",
    children: "Button md",
  },
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (warn): line-height 18px is off-scale (button md's 18px is an allowed exception — otherwise fix this)", severity: "warn", source: "lint" } },
};

export const Secondary: Story = {
  args: {
    variant: "secondary",
    size: "md",
    children: "Button md",
  },
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (warn): line-height 18px is off-scale (button md's 18px is an allowed exception — otherwise fix this)", severity: "warn", source: "lint" } },
};

export const Tertiary: Story = {
  args: {
    variant: "tertiary",
    size: "md",
    children: "Button md",
  },
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (warn): line-height 18px is off-scale (button md's 18px is an allowed exception — otherwise fix this)", severity: "warn", source: "lint" } },
};

export const Disabled: Story = {
  args: {
    variant: "primary",
    size: "md",
    disabled: true,
    children: "Button md",
  },
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (warn): line-height 18px is off-scale (button md's 18px is an allowed exception — otherwise fix this)", severity: "warn", source: "lint" } },
};

export const Small: Story = {
  args: {
    variant: "primary",
    size: "sm",
    children: "Button sm",
  },
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (warn): line-height 18px is off-scale (button md's 18px is an allowed exception — otherwise fix this)", severity: "warn", source: "lint" } },
};

export const Large: Story = {
  args: {
    variant: "primary",
    size: "lg",
    children: "Button lg",
  },
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (warn): line-height 18px is off-scale (button md's 18px is an allowed exception — otherwise fix this)", severity: "warn", source: "lint" } },
};

export const DefaultStates: Story = {
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (warn): line-height 18px is off-scale (button md's 18px is an allowed exception — otherwise fix this)", severity: "warn", source: "lint" } },
  render: () => (
    <div className="gf-flex gf-flex-col gf-gap-4">
      <div className="gf-font-haffer gf-font-medium gf-text-text-h5 gf-leading-text-s gf-text-s-text-secondary gf-tracking-widest gf-uppercase">
        Default States
      </div>
      {(["lg", "md", "sm"] as const).map((size) => (
        <div key={size} className="gf-flex gf-items-center gf-gap-4">
          <Button variant="primary" size={size}>Swap</Button>
          <Button variant="secondary" size={size}>Swap</Button>
          <Button variant="tertiary" size={size}>Swap</Button>
          <Button disabled size={size}>Swap</Button>
        </div>
      ))}
    </div>
  ),
};

export const HoverStates: Story = {
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (warn): line-height 18px is off-scale (button md's 18px is an allowed exception — otherwise fix this)", severity: "warn", source: "lint" } },
  render: () => (
    <div className="gf-flex gf-flex-col gf-gap-4">
      <div className="gf-font-haffer gf-font-medium gf-text-text-h5 gf-leading-text-s gf-text-s-text-secondary gf-tracking-widest gf-uppercase">
        Hover States
      </div>
      <p className="gf-font-haffer gf-font-regular gf-text-text-h5 gf-text-s-text-secondary">
        Hover over buttons to see hover colors
      </p>
      {(["lg", "md", "sm"] as const).map((size) => (
        <div key={size} className="gf-flex gf-items-center gf-gap-4">
          <Button variant="primary" size={size}>Swap</Button>
          <Button variant="secondary" size={size}>Swap</Button>
          <Button variant="tertiary" size={size}>Swap</Button>
          <Button disabled size={size}>Swap</Button>
        </div>
      ))}
    </div>
  ),
};
