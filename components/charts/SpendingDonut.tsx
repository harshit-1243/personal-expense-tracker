"use client";

import React from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { formatCurrency } from "@/lib/utils";

export interface SpendingDonutProps {
  data: { name: string; total: number; color: string }[];
  title?: string;
}

export const SpendingDonut: React.FC<SpendingDonutProps> = ({ data, title = "Spending by category" }) => {
  const total = data.reduce((s, d) => s + d.total, 0);
  const payload = data.filter((d) => d.total > 0);
  if (payload.length === 0) {
    return (
      <div className="h-[280px] flex items-center justify-center text-muted-foreground text-sm">
        No spending data
      </div>
    );
  }
  return (
    <div className="space-y-2">
      {title && <h3 className="text-sm font-medium">{title}</h3>}
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie
            data={payload}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={90}
            paddingAngle={2}
            dataKey="total"
            nameKey="name"
          >
            {payload.map((entry, i) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip formatter={(value: number) => formatCurrency(value)} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};
