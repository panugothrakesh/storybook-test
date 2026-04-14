import React from "react";
import { cn } from "../../../utils/utils";

export interface AssetSelectProps {
  name: string;
  icons?: React.ReactNode[];
  className?: string;
  onClick?: () => void;
}

export const AssetSelect: React.FC<AssetSelectProps> = ({
  name,
  icons,
  className,
  onClick,
}) => {
  return (
    <button
      onClick={onClick}
      className={cn(
        "gf-flex gf-items-center gf-gap-2",
        "gf-font-haffer gf-font-regular",
        "gf-text-text-h2 gf-leading-text-l",
        "gf-text-s-text-primary",
        "gf-cursor-pointer gf-bg-transparent gf-border-none gf-p-0",
        className
      )}
    >
      <span>{name}</span>
      {icons && (
        <div className="gf-flex gf-items-center gf-gap-0">
          {icons.map((icon, i) => (
            <div key={i} className="gf-w-5 gf-h-5 gf-flex-shrink-0">
              {icon}
            </div>
          ))}
        </div>
      )}
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="gf-text-s-text-secondary">
        <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </button>
  );
};
