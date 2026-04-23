import React from "react";
import { cn } from "../../../utils/utils";

export interface StatColumnItemProps {
  label: string;
  value: string;
}

export interface StatColumnProps extends React.HTMLAttributes<HTMLDivElement> {
  items: StatColumnItemProps[];
}

export const StatColumn: React.FC<StatColumnProps> = ({
  items,
  className,
  ...props
}) => {
  return (
    <div
      className={cn(
        "gf-flex gf-rounded-corner-outer gf-py-5 gf-px-6 gf-gap-7 gf-bg-white",
        className
      )}
      {...props}
    >
      {items.map((item, i) => (
        <div key={i} className="gf-flex gf-flex-col gf-gap-1">
          <span className="gf-font-haffer gf-font-medium gf-text-text-h6 gf-leading-text-xs gf-text-s-text-secondary gf-uppercase gf-tracking-[0.07em]">
            {item.label}
          </span>
          <span className="gf-font-haffer gf-font-medium gf-leading-text-s gf-text-s-text-primary" style={{ fontSize: "13px" }}>
            {item.value}
          </span>
        </div>
      ))}
    </div>
  );
};
