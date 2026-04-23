import React from "react";
import { cn } from "../../../utils/utils";

export interface SummaryRow {
  label: string;
  value: string;
}

export interface SummaryBlockProps extends React.HTMLAttributes<HTMLDivElement> {
  rows: SummaryRow[];
}

export const SummaryBlock: React.FC<SummaryBlockProps> = ({
  rows,
  className,
  ...props
}) => {
  return (
    <div
      className={cn(
        "gf-flex gf-flex-col gf-rounded-corner-inner gf-py-[14px] gf-px-4 gf-gap-2 gf-bg-s-background-base",
        className
      )}
      {...props}
    >
      {rows.map((row, i) => (
        <div key={i} className="gf-flex gf-justify-between gf-items-center">
          <span className="gf-font-haffer gf-font-regular gf-text-text-h5 gf-leading-text-s gf-text-s-text-secondary">
            {row.label}
          </span>
          <span className="gf-font-haffer gf-font-medium gf-text-text-h5 gf-leading-text-s gf-text-s-text-primary">
            {row.value}
          </span>
        </div>
      ))}
    </div>
  );
};
