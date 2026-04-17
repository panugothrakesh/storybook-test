import type { Meta, StoryObj } from "@storybook/react";
import { OpacityContainer } from "./OpacityContainer";

const meta = {
  title: "Molecules/OpacityContainer",
  component: OpacityContainer,
  tags: ["autodocs"],
  argTypes: {
    opacity: {
      control: "select",
      options: [10, 30, 50, 70, 100],
    },
  },
} satisfies Meta<typeof OpacityContainer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Opacity10: Story = {
  args: {
    opacity: 10,
    children: "Content",
    className: "gf-w-[200px] gf-h-[120px] gf-font-haffer gf-font-medium gf-text-text-h4 gf-leading-[18px] gf-text-s-text-primary",
  },
};

export const Opacity30: Story = {
  args: {
    opacity: 30,
    children: "Content",
    className: "gf-w-[200px] gf-h-[120px] gf-font-haffer gf-font-medium gf-text-text-h4 gf-leading-[18px] gf-text-s-text-primary",
  },
};

export const Opacity50: Story = {
  args: {
    opacity: 50,
    children: "Content",
    className: "gf-w-[200px] gf-h-[120px] gf-font-haffer gf-font-medium gf-text-text-h4 gf-leading-[18px] gf-text-s-text-primary",
  },
};

export const Opacity70: Story = {
  args: {
    opacity: 70,
    children: "Content",
    className: "gf-w-[200px] gf-h-[120px] gf-font-haffer gf-font-medium gf-text-text-h4 gf-leading-[18px] gf-text-s-text-primary",
  },
};

export const Opacity100: Story = {
  args: {
    opacity: 100,
    children: "Content",
    className: "gf-w-[200px] gf-h-[120px] gf-font-haffer gf-font-medium gf-text-text-h4 gf-leading-[18px] gf-text-s-text-primary",
  },
};

export const AllVariants: Story = {
  render: () => (
    <div className="gf-flex gf-gap-6">
      {([10, 30, 50, 70, 100] as const).map((opacity) => (
        <OpacityContainer
          key={opacity}
          opacity={opacity}
          className="gf-w-[200px] gf-h-[120px] gf-font-haffer gf-font-medium gf-text-text-h4 gf-leading-[18px] gf-text-s-text-primary"
        >
          Content
        </OpacityContainer>
      ))}
    </div>
  ),
};
