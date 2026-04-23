import React from "react";
import { cn } from "../../../utils/utils";

export interface PopupModalProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  description: string;
  actionLabel: string;
  onAction?: () => void;
  onClose?: () => void;
}

const CloseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M4 4L12 12M12 4L4 12" stroke="#908AAD" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const PopupModal: React.FC<PopupModalProps> = ({
  title,
  description,
  actionLabel,
  onAction,
  onClose,
  className,
  ...props
}) => {
  return (
    <div
      className={cn(
        "gf-flex gf-flex-col",
        "gf-w-[440px] gf-rounded-corner-outer",
        "gf-pt-4 gf-px-4 gf-pb-5",
        "gf-gap-8",
        "gf-bg-white/30",
        "gf-backdrop-blur-[150px]",
        className
      )}
      {...props}
    >
      <div className="gf-flex gf-flex-col gf-gap-2">
        <div className="gf-flex gf-justify-between gf-items-center">
          <span className="gf-font-haffer gf-font-medium gf-text-text-h5 gf-leading-text-s gf-text-s-text-primary">
            {title}
          </span>
          <button
            onClick={onClose}
            className="gf-flex-shrink-0 gf-cursor-pointer gf-bg-transparent gf-border-none gf-p-0"
          >
            <CloseIcon />
          </button>
        </div>
        <div className="gf-pr-10">
          <p className="gf-font-haffer gf-font-regular gf-text-text-h4 gf-leading-text-m gf-text-s-text-primary gf-m-0">
            {description}
          </p>
        </div>
      </div>
      <button
        onClick={onAction}
        className={cn(
          "gf-flex gf-items-center gf-justify-center",
          "gf-w-full gf-h-12",
          "gf-rounded-corner-outer",
          "gf-py-3 gf-px-6",
          "gf-bg-s-action-primary gf-text-white",
          "gf-font-haffer gf-font-medium gf-text-text-h3 gf-leading-text-m",
          "gf-cursor-pointer gf-border-none",
          "gf-flex-shrink-0"
        )}
      >
        {actionLabel}
      </button>
    </div>
  );
};

PopupModal.displayName = "PopupModal";
