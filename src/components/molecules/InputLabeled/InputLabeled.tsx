import React from "react";
import { cn } from "../../../utils/utils";

export interface InputLabeledProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

export const InputLabeled = React.forwardRef<HTMLInputElement, InputLabeledProps>(
  ({ className, label, ...props }, ref) => {
    return (
      <div
        className={cn(
          "gf-flex gf-flex-col",
          "gf-w-[400px] gf-rounded-corner-inner",
          "gf-p-4 gf-gap-3",
          "gf-bg-white/70",
          className
        )}
      >
        <label className="gf-font-haffer gf-font-medium gf-text-text-h5 gf-leading-text-s gf-text-s-text-primary">
          {label}
        </label>
        <input
          ref={ref}
          className={cn(
            "gf-bg-transparent gf-outline-none gf-border-none gf-p-0",
            "gf-font-haffer gf-font-regular",
            "gf-text-text-h3 gf-leading-text-m",
            "gf-text-s-text-primary",
            "placeholder:gf-text-s-text-secondary"
          )}
          {...props}
        />
      </div>
    );
  }
);

InputLabeled.displayName = "InputLabeled";
