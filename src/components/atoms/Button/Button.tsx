import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../../utils/utils";

const buttonVariants = cva(
  [
    "gf-inline-flex gf-items-center gf-justify-center",
    "gf-min-w-[120px] gf-px-6",
    "gf-font-haffer gf-font-medium",
    "gf-transition-colors gf-duration-200",
    "gf-cursor-pointer",
  ],
  {
    variants: {
      variant: {
        primary: [
          "gf-bg-s-action-primary gf-text-white",
          "hover:gf-bg-s-action-primary-hover",
        ],
        secondary: [
          "gf-bg-s-action-secondary gf-text-white",
          "hover:gf-bg-s-action-secondary-hover",
        ],
        tertiary: [
          "gf-bg-s-action-tertiary gf-text-s-text-primary",
        ],
        disabled: [
          "gf-bg-s-background-base gf-text-s-text-secondary",
          "gf-cursor-not-allowed gf-pointer-events-none",
        ],
      },
      size: {
        sm: "gf-h-9 gf-rounded-corner-inner gf-text-text-h5 gf-leading-text-s",
        md: "gf-h-10 gf-rounded-corner-inner gf-text-text-h4 gf-leading-[18px]",
        lg: "gf-h-12 gf-rounded-corner-inner gf-text-text-h3 gf-leading-text-m",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          buttonVariants({
            variant: disabled ? "disabled" : variant,
            size,
          }),
          className
        )}
        disabled={disabled}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";
