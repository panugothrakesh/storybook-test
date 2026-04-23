import type { Meta, StoryObj } from "@storybook/react";
import { InputLabeled } from "./InputLabeled";

const meta = {
  title: "Molecules/InputLabeled",
  component: InputLabeled,
  tags: ["autodocs"],
  argTypes: {
    label: { control: "text" },
    placeholder: { control: "text" },
  },
} satisfies Meta<typeof InputLabeled>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Placeholder: Story = {
  args: {
    label: "Refund address",
    placeholder: "Your Bitcoin address",
  },
};

export const Filled: Story = {
  args: {
    label: "Refund address",
    defaultValue: "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq",
  },
};

export const AllStates: Story = {
  args: { label: "Refund address" },
  render: () => (
    <div className="gf-flex gf-flex-col gf-gap-8">
      <InputLabeled label="Refund address" placeholder="Your Bitcoin address" />
      <InputLabeled label="Refund address" defaultValue="bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq" />
    </div>
  ),
};
