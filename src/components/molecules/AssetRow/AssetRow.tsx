import React from "react";
import { cn } from "../../../utils/utils";

export interface AssetRowProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode;
  name: string;
  balance: string;
  price: string;
  change: string;
  total: string;
  changePositive?: boolean;
}

export const AssetRow: React.FC<AssetRowProps> = ({
  icon,
  name,
  balance,
  price,
  change,
  total,
  changePositive = true,
  className,
  ...props
}) => {
  return (
    <div
      className={cn(
        "gf-flex gf-items-center gf-rounded-corner-outer gf-py-[14px] gf-px-5 gf-gap-[14px] gf-bg-white",
        className
      )}
      {...props}
    >
      <div className="gf-w-9 gf-h-9 gf-flex gf-items-center gf-justify-center gf-rounded-full gf-flex-shrink-0 gf-overflow-hidden">
        {icon}
      </div>
      <div className="gf-flex-1 gf-flex gf-flex-col gf-gap-0.5">
        <span className="gf-font-haffer gf-font-medium gf-text-text-h4 gf-leading-text-m gf-text-s-text-primary">
          {name}
        </span>
        <span className="gf-font-haffer gf-font-regular gf-text-text-h5 gf-leading-text-s gf-text-s-text-secondary">
          {balance}
        </span>
      </div>
      <span className="gf-w-[100px] gf-text-right gf-font-haffer gf-font-regular gf-text-text-h4 gf-leading-text-m gf-text-s-text-primary">
        {price}
      </span>
      <span
        className={cn(
          "gf-w-[80px] gf-text-right gf-font-haffer gf-font-medium gf-text-text-h4 gf-leading-text-m",
          changePositive ? "gf-text-s-status-success" : "gf-text-s-status-error"
        )}
      >
        {change}
      </span>
      <span className="gf-w-[100px] gf-text-right gf-font-haffer gf-font-medium gf-text-text-h4 gf-leading-text-m gf-text-s-text-primary">
        {total}
      </span>
    </div>
  );
};
