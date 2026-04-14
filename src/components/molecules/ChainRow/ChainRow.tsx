import React from "react";
import { cn } from "../../../utils/utils";

export interface ChainItemProps {
  icon: React.ReactNode;
  selected?: boolean;
  onClick?: () => void;
  className?: string;
}

export const ChainItem: React.FC<ChainItemProps> = ({
  icon,
  selected,
  onClick,
  className,
}) => {
  return (
    <button
      onClick={onClick}
      className={cn(
        "gf-flex gf-items-center gf-justify-center",
        "gf-w-14 gf-h-10",
        "gf-rounded-corner-inner",
        "gf-py-2 gf-px-4",
        "gf-cursor-pointer gf-border-none",
        "gf-flex-shrink-0",
        selected ? "gf-bg-white/50" : "gf-bg-white/30",
        className
      )}
    >
      <div className="gf-w-6 gf-h-6">{icon}</div>
    </button>
  );
};

export interface ChainRowProps {
  chains: { icon: React.ReactNode; id: string }[];
  selectedId?: string;
  onSelect?: (id: string) => void;
  className?: string;
}

export const ChainRow: React.FC<ChainRowProps> = ({
  chains,
  selectedId,
  onSelect,
  className,
}) => {
  return (
    <div className={cn("gf-flex gf-gap-2", className)}>
      {chains.map((chain) => (
        <ChainItem
          key={chain.id}
          icon={chain.icon}
          selected={chain.id === selectedId}
          onClick={() => onSelect?.(chain.id)}
        />
      ))}
    </div>
  );
};
