import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../../utils/utils";

const sideBadgeVariants = cva(
  [
    "gf-inline-flex gf-items-center gf-rounded-corner-full gf-px-[10px]",
    "gf-font-haffer gf-font-medium",
    "gf-h-[22px]",
  ],
  {
    variants: {
      variant: {
        buy: "gf-bg-[#1DC0891F] gf-text-s-status-success",
        sell: "gf-bg-[#FF005C1F] gf-text-s-status-error",
        open: "gf-bg-s-background-base gf-text-s-text-secondary",
        partial: "gf-bg-[#FC79C12E] gf-text-s-action-primary",
      },
    },
    defaultVariants: {
      variant: "buy",
    },
  }
);

export interface SideBadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof sideBadgeVariants> {}

export const SideBadge: React.FC<SideBadgeProps> = ({
  variant,
  className,
  children,
  ...props
}) => {
  return (
    <span
      className={cn(sideBadgeVariants({ variant }), className)}
      style={{ fontSize: "11px", lineHeight: "14px" }}
      {...props}
    >
      {children}
    </span>
  );
};
