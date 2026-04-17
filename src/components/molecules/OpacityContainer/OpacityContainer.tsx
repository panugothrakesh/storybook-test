import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../../utils/utils";

const opacityContainerVariants = cva(
  [
    "gf-flex gf-items-center gf-justify-center",
    "gf-rounded-corner-outer gf-p-6",
  ],
  {
    variants: {
      opacity: {
        10: "gf-bg-white/10",
        30: "gf-bg-white/30",
        50: "gf-bg-white/50",
        70: "gf-bg-white/70",
        100: "gf-bg-white",
      },
    },
    defaultVariants: {
      opacity: 50,
    },
  }
);

export interface OpacityContainerProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof opacityContainerVariants> {}

export const OpacityContainer = React.forwardRef<
  HTMLDivElement,
  OpacityContainerProps
>(({ className, opacity, children, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(opacityContainerVariants({ opacity }), className)}
      {...props}
    >
      {children}
    </div>
  );
});

OpacityContainer.displayName = "OpacityContainer";
