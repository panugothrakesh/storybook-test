import React from "react";
import { cn } from "../../../utils/utils";

export interface InputFieldProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
}

export const InputField = React.forwardRef<HTMLInputElement, InputFieldProps>(
  ({ className, icon, ...props }, ref) => {
    return (
      <div
        className={cn(
          "gf-flex gf-items-center gf-justify-between",
          "gf-h-10 gf-w-full",
          "gf-rounded-corner-inner",
          "gf-pl-4 gf-pr-3",
          "gf-bg-white/50",
          className
        )}
      >
        <input
          ref={ref}
          className={cn(
            "gf-flex-1 gf-bg-transparent gf-outline-none",
            "gf-font-haffer gf-font-regular",
            "gf-text-text-h4 gf-leading-text-m",
            "gf-text-s-text-primary",
            "placeholder:gf-text-s-text-secondary"
          )}
          {...props}
        />
        {icon && (
          <div className="gf-flex-shrink-0 gf-text-s-text-secondary">
            {icon}
          </div>
        )}
      </div>
    );
  }
);

InputField.displayName = "InputField";
