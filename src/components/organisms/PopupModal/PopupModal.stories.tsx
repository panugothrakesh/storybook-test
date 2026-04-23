import type { Meta, StoryObj } from "@storybook/react";
import { PopupModal } from "./PopupModal";

const meta = {
  title: "Organisms/PopupModal",
  component: PopupModal,
  tags: ["autodocs"],
} satisfies Meta<typeof PopupModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    title: "Hide transaction",
    description:
      "Are you sure you want to hide this transaction?\nThis action does not affect the status or validity of the ongoing transaction.",
    actionLabel: "Hide transaction",
  },
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (danger): raw hex #908AAD — use token `s-text-secondary`", severity: "danger", source: "lint" } },
};

export const WithBackground: Story = {
  args: { title: "Hide transaction", description: "Are you sure you want to hide this transaction?\nThis action does not affect the status or validity of the ongoing transaction.", actionLabel: "Hide transaction" },
  tags: ["adhoc"],
  parameters: { adhoc: { note: "auto-lint (danger): raw hex #908AAD — use token `s-text-secondary`", severity: "danger", source: "lint" } },
  render: () => (
    <div
      className="gf-flex gf-items-center gf-justify-center gf-h-[560px] gf-rounded-corner-outer gf-overflow-clip"
      style={{
        backgroundImage:
          "linear-gradient(in oklab 160deg, oklab(72.6% 0.202 -0.038) 0%, oklab(74.9% 0.174 -0.037) 25%, oklab(88.2% 0.076 -0.020) 55%, oklab(93.7% -0.005 -0.011) 85%)",
      }}
    >
      <PopupModal
        title="Hide transaction"
        description="Are you sure you want to hide this transaction?&#10;This action does not affect the status or validity of the ongoing transaction."
        actionLabel="Hide transaction"
      />
    </div>
  ),
};
