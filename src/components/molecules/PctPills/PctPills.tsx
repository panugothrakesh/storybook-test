import React from "react";
import { cn } from "../../../utils/utils";

export interface PctPillsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onSelect"> {
  options?: string[];
  selectedIndex?: number;
  onSelect?: (index: number) => void;
}

const DEFAULT_OPTIONS = ["25%", "50%", "75%", "Max"];

export const PctPills: React.FC<PctPillsProps> = ({
  options = DEFAULT_OPTIONS,
  selectedIndex,
  onSelect,
  className,
  ...props
}) => {
  return (
    <div className={cn("gf-flex gf-gap-2", className)} {...props}>
      {options.map((option, i) => (
        <button
          key={option}
          onClick={() => onSelect?.(i)}
          className={cn(
            "gf-flex-1 gf-flex gf-items-center gf-justify-center gf-h-7 gf-rounded-corner-full",
            "gf-font-haffer gf-cursor-pointer gf-border-none",
            "gf-transition-colors gf-duration-200",
            i === selectedIndex
              ? "gf-bg-s-action-tertiary gf-font-medium gf-text-s-text-primary"
              : "gf-bg-s-background-base gf-font-regular gf-text-s-text-secondary"
          )}
          style={{ fontSize: "11px", lineHeight: "14px" }}
        >
          {option}
        </button>
      ))}
    </div>
  );
};
