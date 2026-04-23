import React, { useState } from "react";
import { cn } from "../../../utils/utils";

export interface SegmentedControlOption {
  label: string;
  value: string;
}

export interface SegmentedControlProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange"> {
  options: SegmentedControlOption[];
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
  activeColor?: "default" | "success";
}

export const SegmentedControl: React.FC<SegmentedControlProps> = ({
  options,
  defaultValue,
  value: controlledValue,
  onChange,
  activeColor = "default",
  className,
  ...props
}) => {
  const [internalValue, setInternalValue] = useState(
    defaultValue ?? options[0]?.value
  );

  const active = controlledValue ?? internalValue;

  const handleClick = (val: string) => {
    setInternalValue(val);
    onChange?.(val);
  };

  return (
    <div
      className={cn(
        "gf-flex gf-w-[220px] gf-rounded-corner-inner gf-p-1 gf-gap-1 gf-bg-s-background-base",
        className
      )}
      {...props}
    >
      {options.map((opt) => {
        const isActive = opt.value === active;
        const activeBg =
          activeColor === "success"
            ? "gf-bg-s-status-success"
            : "gf-bg-white";
        const activeText =
          activeColor === "success" ? "gf-text-white" : "gf-text-s-text-primary";
        return (
          <button
            key={opt.value}
            onClick={() => handleClick(opt.value)}
            className={cn(
              "gf-flex-1 gf-flex gf-items-center gf-justify-center gf-h-8 gf-rounded-[10px]",
              "gf-font-haffer gf-cursor-pointer gf-border-none gf-transition-colors gf-duration-200",
              isActive
                ? [activeBg, activeText, "gf-font-medium"]
                : "gf-bg-transparent gf-text-s-text-secondary gf-font-regular"
            )}
            style={{ fontSize: "13px", lineHeight: "16px" }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
};
