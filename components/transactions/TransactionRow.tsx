"use client";

import React from "react";
import { TableCell, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDateShort, getConfidenceRingClass } from "@/lib/utils";
import { CategoryPicker, type CategoryOption } from "./CategoryPicker";
import { AlertTriangle, SplitSquareVertical } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";

export interface TransactionRowData {
  id: string;
  date: string;
  merchantRaw: string;
  amount: number;
  category: { id: string; name: string; color: string } | null;
  confidenceScore: number | null;
  isIncome: boolean;
  isAnomaly?: boolean;
  anomalyCount?: number;
  selected?: boolean;
}

export interface TransactionRowProps {
  transaction: TransactionRowData;
  categories: CategoryOption[];
  onCategoryChange: (transactionId: string, categoryId: string, context?: { merchantRaw: string; fromCategoryId: string | null }) => void;
  onSelect?: (transactionId: string, selected: boolean) => void;
  selected?: boolean;
  focused?: boolean;
  onApprove?: (transactionId: string) => void;
  onSplit?: (transaction: TransactionRowData) => void;
}

export const TransactionRow: React.FC<TransactionRowProps> = ({
  transaction,
  categories,
  onCategoryChange,
  onSelect,
  selected,
  focused,
  onApprove,
  onSplit,
}) => {
  const cat = transaction.category
    ? {
        id: transaction.category.id,
        name: transaction.category.name,
        color: transaction.category.color,
      }
    : null;

  return (
    <TableRow
      data-focused={focused}
      className={focused ? "bg-muted/50" : undefined}
    >
      {onSelect && (
        <TableCell className="w-10">
          <Checkbox
            checked={selected ?? false}
            onCheckedChange={(c) => onSelect(transaction.id, c === true)}
          />
        </TableCell>
      )}
      <TableCell className="text-muted-foreground whitespace-nowrap">
        {formatDateShort(transaction.date)}
      </TableCell>
      <TableCell className="font-medium">{transaction.merchantRaw}</TableCell>
      <TableCell className="text-right font-mono">
        <span className={transaction.isIncome ? "text-green-600 dark:text-green-400" : ""}>
          {formatCurrency(transaction.amount)}
        </span>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <span
            className={`inline-block w-2 h-2 rounded-full ring-2 ${getConfidenceRingClass(transaction.confidenceScore)}`}
            title={`Confidence: ${transaction.confidenceScore != null ? Math.round(transaction.confidenceScore * 100) : "?"}%`}
          />
          <CategoryPicker
            categories={categories}
            value={cat}
            onSelect={(c) => onCategoryChange(transaction.id, c.id, { merchantRaw: transaction.merchantRaw, fromCategoryId: transaction.category?.id ?? null })}
          />
        </div>
      </TableCell>
      <TableCell className="w-10">
        <div className="flex items-center gap-1">
          {(transaction.anomalyCount ?? 0) > 0 && (
            <AlertTriangle className="h-4 w-4 text-amber-500" title="Anomaly" />
          )}
          {onSplit && !transaction.isIncome && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => onSplit(transaction)}
              title="Split transaction"
            >
              <SplitSquareVertical className="h-4 w-4" />
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
};
