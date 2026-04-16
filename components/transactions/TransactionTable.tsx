"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TransactionRow, type TransactionRowData } from "./TransactionRow";
import { BulkActionBar } from "./BulkActionBar";
import type { CategoryOption } from "./CategoryPicker";
import { toast } from "sonner";

export interface TransactionTableProps {
  initialTransactions: TransactionRowData[];
  total: number;
  page: number;
  totalPages: number;
  categories: CategoryOption[];
  onPageChange: (page: number) => void;
  onRefresh: () => void;
  onCategoryChange: (transactionId: string, categoryId: string, context?: { merchantRaw: string; fromCategoryId: string | null }) => Promise<void>;
  onBulkRecategorize?: (transactionIds: string[], categoryId: string) => Promise<void>;
  onSplit?: (transaction: TransactionRowData) => void;
}

export const TransactionTable: React.FC<TransactionTableProps> = ({
  initialTransactions,
  total,
  page,
  totalPages,
  categories,
  onPageChange,
  onRefresh,
  onCategoryChange,
  onBulkRecategorize,
  onSplit,
}) => {
  const [transactions, setTransactions] = useState(initialTransactions);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [focusedIndex, setFocusedIndex] = useState(0);

  useEffect(() => {
    setTransactions(initialTransactions);
  }, [initialTransactions]);

  const handleCategoryChange = useCallback(
    async (transactionId: string, categoryId: string, context?: { merchantRaw: string; fromCategoryId: string | null }) => {
      const prev = transactions.find((t) => t.id === transactionId);
      if (!prev) return;
      setTransactions((list) =>
        list.map((t) => {
          if (t.id !== transactionId) return t;
          const cat = categories.find((c) => c.id === categoryId);
          return { ...t, category: cat ?? null };
        })
      );
      try {
        await onCategoryChange(transactionId, categoryId, context);
      } catch {
        setTransactions((list) =>
          list.map((t) => (t.id === transactionId ? { ...t, category: prev.category } : t))
        );
        toast.error("Failed to update category");
      }
    },
    [transactions, categories, onCategoryChange]
  );

  const handleSelect = useCallback((id: string, selected: boolean) => {
    setSelectedIds((s) => {
      const next = new Set(s);
      if (selected) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const handleBulkRecategorize = useCallback(
    async (categoryId: string) => {
      const ids = Array.from(selectedIds);
      if (ids.length === 0 || !onBulkRecategorize) return;
      try {
        await onBulkRecategorize(ids, categoryId);
        toast.success("Recategorized " + ids.length + " transactions");
        setSelectedIds(new Set());
        onRefresh();
      } catch {
        toast.error("Failed to recategorize");
      }
    },
    [selectedIds, onBulkRecategorize, onRefresh]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "j" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setFocusedIndex((i) => Math.min(i + 1, transactions.length - 1));
      } else if (e.key === "k" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setFocusedIndex((i) => Math.max(i - 1, 0));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [transactions.length]);

  const showBulk = selectedIds.size > 0 && onBulkRecategorize;

  return (
    <div className="space-y-4">
      {showBulk && (
        <BulkActionBar
          selectedCount={selectedIds.size}
          onClearSelection={() => setSelectedIds(new Set())}
          categories={categories}
          onRecategorize={handleBulkRecategorize}
        />
      )}
      <Table>
        <TableHeader>
          <TableRow>
            {onBulkRecategorize && <TableHead className="w-10" />}
            <TableHead>Date</TableHead>
            <TableHead>Merchant</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead>Category</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {transactions.map((tx, i) => (
            <TransactionRow
              key={tx.id}
              transaction={{
                ...tx,
                selected: selectedIds.has(tx.id),
              }}
              categories={categories}
              onCategoryChange={handleCategoryChange}
              onSelect={onBulkRecategorize ? handleSelect : undefined}
              selected={selectedIds.has(tx.id)}
              focused={i === focusedIndex}
              onSplit={onSplit}
            />
          ))}
        </TableBody>
      </Table>
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} of {totalPages} ({total} total)
          </p>
          <div className="flex gap-2">
            <button
              className="text-sm font-medium text-primary disabled:opacity-50"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              Previous
            </button>
            <button
              className="text-sm font-medium text-primary disabled:opacity-50"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
