"use client";

import React from "react";
import { formatCurrency } from "@/lib/utils";

export interface BudgetBarProps {
  data: { categoryName: string; budget: number; actual: number; percentage: number }[];
  title?: string;
}

export const BudgetBar: React.FC<BudgetBarProps> = ({
  data,
  title = "Budget vs actual",
}) => {
  if (data.length === 0) {
    return (
      <div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm">
        No budgets set
      </div>
    );
  }
  return (
    <div className="space-y-2">
      {title && <h3 className="text-sm font-medium">{title}</h3>}
      <div className="space-y-3">
        {data.map((d) => (
          <div key={d.categoryName} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span>{d.categoryName}</span>
              <span className="text-muted-foreground">
                {formatCurrency(d.actual)} / {formatCurrency(d.budget)}
              </span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  d.percentage > 100 ? "bg-destructive" : d.percentage > 80 ? "bg-amber-500" : "bg-primary"
                }`}
                style={{ width: `${Math.min(d.percentage, 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
