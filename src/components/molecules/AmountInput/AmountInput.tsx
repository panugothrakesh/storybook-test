import React from "react";
import { cn } from "../../../utils/utils";

export interface AmountInputProps extends React.HTMLAttributes<HTMLDivElement> {
  label?: string;
  balance?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  tokenIcon?: React.ReactNode;
  tokenSymbol?: string;
  onTokenSelect?: () => void;
}

export const AmountInput: React.FC<AmountInputProps> = ({
  label,
  balance,
  value,
  onValueChange,
  tokenIcon,
  tokenSymbol,
  onTokenSelect,
  className,
  ...props
}) => {
  return (
    <div
      className={cn(
        "gf-flex gf-flex-col gf-rounded-corner-outer gf-py-5 gf-px-5 gf-gap-2 gf-bg-white",
        className
      )}
      {...props}
    >
      <div className="gf-flex gf-items-center gf-justify-between">
        {label && (
          <span className="gf-font-haffer gf-font-medium gf-text-s-text-secondary gf-uppercase gf-tracking-[0.07em]" style={{ fontSize: "11px", lineHeight: "14px" }}>
            {label}
          </span>
        )}
        {balance && (
          <span className="gf-font-haffer gf-font-regular gf-text-s-text-secondary" style={{ fontSize: "11px", lineHeight: "14px" }}>
            {balance}
          </span>
        )}
      </div>
      <div className="gf-flex gf-items-center gf-justify-between gf-h-16 gf-rounded-corner-inner gf-px-5 gf-bg-s-background-base">
        <input
          type="text"
          value={value}
          onChange={(e) => onValueChange?.(e.target.value)}
          className="gf-flex-1 gf-bg-transparent gf-outline-none gf-font-haffer gf-font-medium gf-text-s-text-primary"
          style={{ fontSize: "24px", lineHeight: "28px" }}
        />
        <button
          onClick={onTokenSelect}
          className={cn(
            "gf-flex gf-items-center gf-h-9 gf-rounded-corner-full gf-px-3 gf-gap-2 gf-bg-white",
            "gf-cursor-pointer gf-border-none"
          )}
        >
          {tokenIcon && (
            <div className="gf-w-5 gf-h-5 gf-flex gf-items-center gf-justify-center gf-rounded-full gf-flex-shrink-0 gf-overflow-hidden">
              {tokenIcon}
            </div>
          )}
          {tokenSymbol && (
            <span className="gf-font-haffer gf-font-medium gf-text-s-text-primary" style={{ fontSize: "13px", lineHeight: "16px" }}>
              {tokenSymbol}
            </span>
          )}
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="gf-flex-shrink-0">
            <path d="M3 4.5L6 7.5L9 4.5" stroke="#908AAD" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  );
};
