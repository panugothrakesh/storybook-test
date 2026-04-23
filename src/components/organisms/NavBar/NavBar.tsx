import React from "react";
import { cn } from "../../../utils/utils";

export interface NavLink {
  label: string;
  href?: string;
  active?: boolean;
  onClick?: () => void;
}

export interface NavBarProps extends React.HTMLAttributes<HTMLDivElement> {
  logo?: React.ReactNode;
  brandName?: string;
  links?: NavLink[];
  primaryAction?: {
    label: string;
    onClick?: () => void;
  };
  walletAddress?: string;
  onWalletClick?: () => void;
  walletIcon?: React.ReactNode;
}

export const NavBar: React.FC<NavBarProps> = ({
  logo,
  brandName = "Garden",
  links = [],
  primaryAction,
  walletAddress,
  onWalletClick,
  walletIcon,
  className,
  ...props
}) => {
  return (
    <div
      className={cn(
        "gf-flex gf-items-center gf-justify-between gf-rounded-corner-outer gf-px-7 gf-h-16 gf-bg-white",
        className
      )}
      {...props}
    >
      <div className="gf-flex gf-items-center gf-gap-7">
        <div className="gf-flex gf-items-center gf-gap-2">
          {logo && (
            <div className="gf-w-7 gf-h-7 gf-rounded-lg gf-flex-shrink-0 gf-overflow-hidden">
              {logo}
            </div>
          )}
          <span className="gf-font-haffer gf-font-medium gf-text-text-h3 gf-leading-text-m gf-text-s-text-primary">
            {brandName}
          </span>
        </div>
        {links.length > 0 && (
          <div className="gf-flex gf-gap-1">
            {links.map((link, i) => (
              <button
                key={i}
                onClick={link.onClick}
                className={cn(
                  "gf-flex gf-items-center gf-h-8 gf-rounded-corner-full gf-px-4",
                  "gf-font-haffer gf-font-medium gf-text-text-h4 gf-leading-text-m",
                  "gf-cursor-pointer gf-border-none gf-transition-colors gf-duration-200",
                  link.active
                    ? "gf-bg-s-background-base gf-text-s-text-primary"
                    : "gf-bg-transparent gf-text-s-text-secondary"
                )}
              >
                {link.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="gf-flex gf-items-center gf-gap-3">
        {primaryAction && (
          <button
            onClick={primaryAction.onClick}
            className={cn(
              "gf-flex gf-items-center gf-h-9 gf-rounded-corner-inner gf-px-5",
              "gf-font-haffer gf-font-medium gf-text-text-h5 gf-leading-text-s gf-text-white",
              "gf-bg-s-action-primary gf-cursor-pointer gf-border-none",
              "hover:gf-bg-s-action-primary-hover gf-transition-colors gf-duration-200"
            )}
          >
            {primaryAction.label}
          </button>
        )}
        {walletAddress && (
          <button
            onClick={onWalletClick}
            className={cn(
              "gf-flex gf-items-center gf-h-9 gf-rounded-corner-full gf-px-[14px] gf-gap-2",
              "gf-bg-s-background-base gf-cursor-pointer gf-border-none",
              "gf-transition-colors gf-duration-200"
            )}
          >
            {walletIcon ? (
              <div className="gf-w-4 gf-h-4 gf-rounded-full gf-flex-shrink-0 gf-overflow-hidden">
                {walletIcon}
              </div>
            ) : (
              <div className="gf-w-4 gf-h-4 gf-rounded-full gf-bg-s-action-primary gf-flex-shrink-0" />
            )}
            <span className="gf-font-haffer gf-font-regular gf-text-text-h5 gf-leading-text-s gf-text-s-text-primary">
              {walletAddress}
            </span>
          </button>
        )}
      </div>
    </div>
  );
};
