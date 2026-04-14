import type { Meta, StoryObj } from "@storybook/react";
import { InputField } from "./InputField";

const SearchIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M7.333 12.667A5.333 5.333 0 1 0 7.333 2a5.333 5.333 0 0 0 0 10.667ZM14 14l-2.9-2.9" stroke="currentColor" strokeWidth="1.333" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const meta = {
  title: "Molecules/InputField",
  component: InputField,
  tags: ["autodocs"],
  argTypes: {
    placeholder: { control: "text" },
  },
} satisfies Meta<typeof InputField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  args: {
    placeholder: "Search by transaction hash or address",
    icon: <SearchIcon />,
  },
};

export const Filled: Story = {
  args: {
    defaultValue: "1tbq0e...4xqX",
    icon: <SearchIcon />,
  },
};

export const AllStates: Story = {
  render: () => (
    <div className="gf-flex gf-flex-col gf-gap-6 gf-max-w-[400px]">
      <InputField
        placeholder="Search by transaction hash or address"
        icon={<SearchIcon />}
      />
      <InputField
        defaultValue="1tbq0e...4xqX"
        icon={<SearchIcon />}
      />
    </div>
  ),
};
