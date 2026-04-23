import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../../utils/utils";

const chipVariants = cva(
  [
    "gf-inline-flex gf-items-center",
    "gf-rounded-corner-full",
    "gf-bg-white",
    "gf-font-haffer gf-font-regular",
    "gf-text-s-text-primary",
  ],
  {
    variants: {
      size: {
        default: "gf-h-8 gf-py-1 gf-text-text-h3 gf-leading-text-m",
        sm: "gf-h-6 gf-py-1 gf-text-text-h5 gf-leading-text-s",
      },
      iconPosition: {
        none: "",
        left: "",
        right: "",
        both: "",
        "icon-only": "gf-justify-center",
      },
    },
    compoundVariants: [
      { size: "default", iconPosition: "none", className: "gf-px-3" },
      { size: "default", iconPosition: "left", className: "gf-pl-2 gf-pr-3 gf-gap-2" },
      { size: "default", iconPosition: "right", className: "gf-pl-3 gf-pr-2 gf-gap-2" },
      { size: "default", iconPosition: "both", className: "gf-px-2 gf-gap-2" },
      { size: "default", iconPosition: "icon-only", className: "gf-w-8 gf-px-2 gf-gap-2" },
      { size: "sm", iconPosition: "none", className: "gf-px-3" },
      { size: "sm", iconPosition: "left", className: "gf-pl-2 gf-pr-3 gf-gap-1" },
      { size: "sm", iconPosition: "right", className: "gf-pl-3 gf-pr-2 gf-gap-1" },
      { size: "sm", iconPosition: "both", className: "gf-px-2 gf-gap-1" },
      { size: "sm", iconPosition: "icon-only", className: "gf-w-6 gf-px-2" },
    ],
    defaultVariants: {
      size: "default",
      iconPosition: "none",
    },
  }
);

export interface ChipProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof chipVariants> {
  label?: string;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
}

export const Chip: React.FC<ChipProps> = ({
  className,
  size,
  iconPosition,
  label,
  iconLeft,
  iconRight,
  ...props
}) => {
  const resolvedPosition =
    iconPosition ??
    (iconLeft && iconRight
      ? "both"
      : iconLeft
        ? "left"
        : iconRight
          ? "right"
          : !label && (iconLeft || iconRight)
            ? "icon-only"
            : "none");

  const isIconOnly = resolvedPosition === "icon-only";

  return (
    <div
      className={cn(chipVariants({ size, iconPosition: resolvedPosition }), className)}
      {...props}
    >
      {iconLeft && <div className="gf-flex-shrink-0">{iconLeft}</div>}
      {!isIconOnly && label && <span>{label}</span>}
      {iconRight && <div className="gf-flex-shrink-0">{iconRight}</div>}
    </div>
  );
};

Chip.displayName = "Chip";
