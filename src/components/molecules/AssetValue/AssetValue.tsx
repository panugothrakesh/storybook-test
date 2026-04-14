import React from "react";
import { cn } from "../../../utils/utils";

export interface AssetValueProps {
  value: string;
  icons?: React.ReactNode[];
  variant?: "primary" | "secondary";
  className?: string;
}

export const AssetValue: React.FC<AssetValueProps> = ({
  value,
  icons,
  variant = "primary",
  className,
}) => {
  return (
    <div className={cn("gf-flex gf-items-center gf-gap-2 gf-w-fit", className)}>
      <span
        className={cn(
          "gf-font-haffer gf-font-regular gf-text-text-h3 gf-leading-text-m gf-text-right",
          variant === "primary" ? "gf-text-s-text-primary" : "gf-text-s-text-secondary"
        )}
      >
        {value}
      </span>
      {icons && icons.length > 0 && (
        <div
          className={cn(
            "gf-relative gf-flex-shrink-0",
            variant === "secondary" && "gf-opacity-70"
          )}
          style={{
            width: `${20 + (icons.length - 1) * 18}px`,
            height: "20px",
          }}
        >
          {icons.map((icon, i) => (
            <div
              key={i}
              className="gf-absolute gf-top-0 gf-w-5 gf-h-5"
              style={{ left: `${i * 18}px` }}
            >
              {icon}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
