import React from "react";
import { cn } from "../../../utils/utils";

export interface FillProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  percent: number;
  label?: string;
}

export const FillProgress: React.FC<FillProgressProps> = ({
  percent,
  label,
  className,
  ...props
}) => {
  const clampedPercent = Math.min(100, Math.max(0, percent));
  const isFilled = clampedPercent >= 100;

  const displayLabel =
    label ??
    (isFilled ? "Filled" : clampedPercent === 0 ? "0% filled" : `${clampedPercent}% filled`);

  return (
    <div className={cn("gf-flex gf-items-center gf-gap-[10px]", className)} {...props}>
      <div className="gf-flex-1 gf-h-1 gf-rounded-corner-full gf-overflow-clip gf-bg-s-background-base">
        <div
          className={cn(
            "gf-h-full",
            isFilled ? "gf-bg-s-status-success" : "gf-bg-s-action-primary"
          )}
          style={{ width: `${clampedPercent}%` }}
        />
      </div>
      <span
        className="gf-w-[60px] gf-font-haffer gf-font-regular gf-text-s-text-secondary gf-flex-shrink-0"
        style={{ fontSize: "11px", lineHeight: "14px" }}
      >
        {displayLabel}
      </span>
    </div>
  );
};
