import React from "react";
import { cn } from "../../../utils/utils";

export type TableStatus = "completed" | "in-progress" | "expired";

const statusStyles: Record<TableStatus, string> = {
  completed: "gf-bg-[#B6FBE3]",
  "in-progress": "gf-bg-[#C2E9FF]",
  expired: "gf-bg-[#FFE6B2]",
};

const statusLabels: Record<TableStatus, string> = {
  completed: "Completed",
  "in-progress": "In progress",
  expired: "Expired",
};

export interface TableColumn {
  key: string;
  header: string;
  width?: string;
  grow?: boolean;
}

export interface TableRow {
  [key: string]: string | TableStatus;
}

export interface TableProps extends React.HTMLAttributes<HTMLDivElement> {
  columns: TableColumn[];
  rows: TableRow[];
  statusKey?: string;
}

export const Table: React.FC<TableProps> = ({
  columns,
  rows,
  statusKey = "status",
  className,
  ...props
}) => {
  return (
    <div
      className={cn(
        "gf-flex gf-flex-col gf-rounded-corner-outer gf-overflow-clip",
        className
      )}
      {...props}
    >
      <div className="gf-flex gf-items-center gf-h-10 gf-px-6 gf-gap-20 gf-bg-white/50 gf-flex-shrink-0">
        {columns.map((col) => (
          <span
            key={col.key}
            className={cn(
              "gf-font-haffer gf-font-regular gf-text-text-h5 gf-leading-text-s gf-text-s-text-secondary",
              col.grow
                ? "gf-grow gf-shrink gf-basis-0"
                : "gf-flex-shrink-0",
              col.width
            )}
          >
            {col.header}
          </span>
        ))}
      </div>
      {rows.map((row, i) => (
        <div
          key={i}
          className={cn(
            "gf-flex gf-items-center gf-h-10 gf-px-6 gf-gap-20 gf-flex-shrink-0",
            i % 2 !== 0 && "gf-bg-white/50"
          )}
        >
          {columns.map((col) => {
            const value = row[col.key];
            const isStatus = col.key === statusKey;

            if (isStatus && value) {
              const status = value as TableStatus;
              return (
                <div
                  key={col.key}
                  className={cn(
                    "gf-inline-block gf-rounded-corner-full gf-py-0.5 gf-px-2.5 gf-h-fit",
                    statusStyles[status] ?? "",
                    col.grow
                      ? "gf-grow gf-shrink gf-basis-0"
                      : "gf-flex-shrink-0",
                    col.width
                  )}
                >
                  <span className="gf-font-haffer gf-font-regular gf-text-text-h5 gf-leading-text-s gf-text-s-text-primary gf-text-center">
                    {statusLabels[status] ?? value}
                  </span>
                </div>
              );
            }

            return (
              <span
                key={col.key}
                className={cn(
                  "gf-font-haffer gf-font-regular gf-text-text-h4 gf-leading-[18px] gf-text-s-text-primary",
                  col.grow
                    ? "gf-grow gf-shrink gf-basis-0"
                    : "gf-flex-shrink-0",
                  col.width
                )}
              >
                {value}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

Table.displayName = "Table";
