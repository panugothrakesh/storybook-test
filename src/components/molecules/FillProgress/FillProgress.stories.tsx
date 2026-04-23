import type { Meta, StoryObj } from "@storybook/react";
import { FillProgress } from "./FillProgress";

const meta = {
  title: "Molecules/FillProgress",
  component: FillProgress,
  tags: ["autodocs"],
} satisfies Meta<typeof FillProgress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (danger): `gf-gap-[10px]` — 10px is not a multiple of 4; nearest on-grid: 12px", severity: "danger", source: "lint" } },
  args: { percent: 0 },
};

export const PartiallyFilled: Story = {
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (danger): `gf-gap-[10px]` — 10px is not a multiple of 4; nearest on-grid: 12px", severity: "danger", source: "lint" } },
  args: { percent: 47 },
};

export const Filled: Story = {
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (danger): `gf-gap-[10px]` — 10px is not a multiple of 4; nearest on-grid: 12px", severity: "danger", source: "lint" } },
  args: { percent: 100 },
};

export const AllStates: Story = {
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (danger): `gf-gap-[10px]` — 10px is not a multiple of 4; nearest on-grid: 12px", severity: "danger", source: "lint" } },
  args: { percent: 0 },
  render: () => (
    <div className="gf-flex gf-flex-col gf-gap-3" style={{ width: 300 }}>
      <FillProgress percent={0} />
      <FillProgress percent={47} />
      <FillProgress percent={100} />
    </div>
  ),
};
