import React from "react";
import { cn } from "../../../utils/utils";

export interface StatItemProps {
  label: string;
  value: string;
  icon?: React.ReactNode;
  className?: string;
}

export const StatItem: React.FC<StatItemProps> = ({
  label,
  value,
  icon,
  className,
}) => {
  return (
    <div className={cn("gf-flex gf-flex-col gf-gap-1", className)}>
      <div className="gf-flex gf-items-center gf-gap-1">
        <span className="gf-font-haffer gf-font-regular gf-text-text-h5 gf-leading-text-s gf-text-s-text-primary">
          {label}
        </span>
        {icon && (
          <div className="gf-w-3 gf-h-3 gf-flex-shrink-0">
            {icon}
          </div>
        )}
      </div>
      <span className="gf-font-haffer gf-font-regular gf-text-text-h2 gf-leading-text-l gf-text-s-text-primary">
        {value}
      </span>
    </div>
  );
};

export interface StatsProps {
  items: StatItemProps[];
  className?: string;
}

export const Stats: React.FC<StatsProps> = ({ items, className }) => {
  return (
    <div className={cn("gf-flex gf-gap-10", className)}>
      {items.map((item, i) => (
        <StatItem key={i} {...item} />
      ))}
    </div>
  );
};
