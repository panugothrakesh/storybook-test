import React, { useState } from "react";
import { cn } from "../../../utils/utils";

export interface TabSwitchProps {
  tabs: string[];
  defaultIndex?: number;
  onChange?: (index: number) => void;
  className?: string;
}

export const TabSwitch: React.FC<TabSwitchProps> = ({
  tabs,
  defaultIndex = 0,
  onChange,
  className,
}) => {
  const [active, setActive] = useState(defaultIndex);

  const handleClick = (index: number) => {
    setActive(index);
    onChange?.(index);
  };

  return (
    <div
      className={cn(
        "gf-flex gf-w-fit",
        "gf-rounded-corner-full gf-overflow-clip",
        "gf-bg-white/50",
        className
      )}
    >
      {tabs.map((tab, i) => (
        <button
          key={tab}
          onClick={() => handleClick(i)}
          className={cn(
            "gf-flex gf-items-center gf-justify-center",
            "gf-h-8 gf-px-3 gf-py-1.5",
            "gf-font-haffer gf-font-medium",
            "gf-text-text-h4 gf-leading-text-m",
            "gf-text-s-text-primary",
            "gf-cursor-pointer gf-border-none",
            "gf-transition-colors gf-duration-200",
            active === i
              ? "gf-bg-white gf-rounded-[16px]"
              : "gf-bg-transparent"
          )}
        >
          {tab}
        </button>
      ))}
    </div>
  );
};
