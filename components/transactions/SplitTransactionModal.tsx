"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CategoryPicker, type CategoryOption } from "./CategoryPicker";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";

export interface SplitTransactionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: {
    id: string;
    merchantRaw: string;
    amount: number;
  };
  categories: CategoryOption[];
  onSplit: (splits: { amount: number; categoryId: string; note?: string }[]) => Promise<void>;
}

export const SplitTransactionModal: React.FC<SplitTransactionModalProps> = ({
  open,
  onOpenChange,
  transaction,
  categories,
  onSplit,
}) => {
  const total = Math.abs(transaction.amount);
  const [splits, setSplits] = useState<
    { amount: number; categoryId: string; note?: string; category: CategoryOption | null }[]
  >([{ amount: total, categoryId: "", note: "", category: null }]);

  const addSplit = () => {
    setSplits((s) => [...s, { amount: 0, categoryId: "", note: "", category: null }]);
  };
  const removeSplit = (i: number) => {
    setSplits((s) => s.filter((_, idx) => idx !== i));
  };
  const updateSplit = (i: number, upd: Partial<(typeof splits)[0]>) => {
    setSplits((s) => s.map((x, idx) => (idx === i ? { ...x, ...upd } : x)));
  };

  const sum = splits.reduce((a, b) => a + b.amount, 0);
  const valid = Math.abs(sum - total) < 0.01 && splits.every((s) => s.categoryId && s.amount > 0);

  async function handleSubmit() {
    if (!valid) return;
    const payload = splits
      .filter((s) => s.amount > 0 && s.categoryId)
      .map((s) => ({ amount: s.amount, categoryId: s.categoryId, note: s.note || undefined }));
    try {
      await onSplit(payload);
      toast.success("Transaction split");
      onOpenChange(false);
    } catch {
      toast.error("Failed to split");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Split transaction</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          {transaction.merchantRaw} — {formatCurrency(total)}
        </p>
        <div className="space-y-4 max-h-[60vh] overflow-auto">
          {splits.map((split, i) => (
            <div key={i} className="flex gap-2 items-end flex-wrap">
              <div className="flex-1 min-w-[100px] space-y-1">
                <Label>Amount</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={split.amount || ""}
                  onChange={(e) => updateSplit(i, { amount: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="flex-1 min-w-[120px] space-y-1">
                <Label>Category</Label>
                <CategoryPicker
                  categories={categories}
                  value={split.category}
                  onSelect={(c) => updateSplit(i, { categoryId: c.id, category: c })}
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => removeSplit(i)}
                disabled={splits.length <= 1}
              >
                ×
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={addSplit}>
            Add split
          </Button>
        </div>
        <p className="text-sm">
          Total: {formatCurrency(sum)} {Math.abs(sum - total) >= 0.01 && "(must equal " + formatCurrency(total) + ")"}
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!valid}>
            Split
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
