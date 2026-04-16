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
import { toast } from "sonner";

export interface AddTransactionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: CategoryOption[];
  onAdd: (data: {
    date: string;
    merchantRaw: string;
    amount: number;
    categoryId: string;
    isIncome: boolean;
  }) => Promise<void>;
}

export const AddTransactionModal: React.FC<AddTransactionModalProps> = ({
  open,
  onOpenChange,
  categories,
  onAdd,
}) => {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [merchantRaw, setMerchantRaw] = useState("");
  const [amount, setAmount] = useState("");
  const [isIncome, setIsIncome] = useState(false);
  const [category, setCategory] = useState<CategoryOption | null>(categories[0] ?? null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (!category || Number.isNaN(amt)) {
      toast.error("Fill in all fields");
      return;
    }
    setLoading(true);
    try {
      await onAdd({
        date: new Date(date).toISOString(),
        merchantRaw,
        amount: isIncome ? Math.abs(amt) : -Math.abs(amt),
        categoryId: category.id,
        isIncome,
      });
      toast.success("Transaction added");
      onOpenChange(false);
      setMerchantRaw("");
      setAmount("");
    } catch {
      toast.error("Failed to add transaction");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add transaction</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Date</Label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label>Merchant</Label>
            <Input
              value={merchantRaw}
              onChange={(e) => setMerchantRaw(e.target.value)}
              placeholder="Merchant name"
              required
            />
          </div>
          <div className="space-y-2">
            <Label>Amount</Label>
            <Input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              required
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isIncome"
              checked={isIncome}
              onChange={(e) => setIsIncome(e.target.checked)}
              className="rounded border-input"
            />
            <Label htmlFor="isIncome">Income</Label>
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            <CategoryPicker
              categories={categories}
              value={category}
              onSelect={setCategory}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Adding..." : "Add"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
