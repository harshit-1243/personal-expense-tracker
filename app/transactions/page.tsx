"use client";

import { useState, useCallback } from "react";
import useSWR from "swr";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TransactionTable } from "@/components/transactions/TransactionTable";
import { AddTransactionModal } from "@/components/transactions/AddTransactionModal";
import { SplitTransactionModal } from "@/components/transactions/SplitTransactionModal";
import { Skeleton } from "@/components/ui/skeleton";
import type { CategoryOption } from "@/components/transactions/CategoryPicker";
import type { TransactionRowData } from "@/components/transactions/TransactionRow";
import { Download, Plus } from "lucide-react";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function TransactionsPage() {
  const [page, setPage] = useState(1);
  const [categoryId, setCategoryId] = useState<string>("");
  const [merchantSearch, setMerchantSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [splitTx, setSplitTx] = useState<TransactionRowData | null>(null);

  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", "20");
  if (categoryId) params.set("categoryId", categoryId);
  if (merchantSearch) params.set("merchantSearch", merchantSearch);

  const { data, mutate } = useSWR<{
    transactions: TransactionRowData[];
    total: number;
    page: number;
    totalPages: number;
  }>(`/api/transactions?${params}`, fetcher);

  const { data: categoriesData } = useSWR<{ id: string; name: string; color: string }[]>(
    "/api/categories",
    fetcher
  );
  const categories: CategoryOption[] = categoriesData ?? [];

  const handleCategoryChange = useCallback(
    async (
      transactionId: string,
      newCategoryId: string,
      context?: { merchantRaw: string; fromCategoryId: string | null }
    ) => {
      const res = await fetch(`/api/transactions/${transactionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId: newCategoryId }),
      });
      if (!res.ok) throw new Error("Failed");
      if (context?.merchantRaw && context?.fromCategoryId) {
        await fetch("/api/corrections", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            merchantPattern: context.merchantRaw,
            fromCategoryId: context.fromCategoryId,
            toCategoryId: newCategoryId,
          }),
        }).catch(() => {});
      }
    },
    []
  );

  const handleBulkRecategorize = useCallback(
    async (transactionIds: string[], categoryId: string) => {
      await Promise.all(
        transactionIds.map((id) =>
          fetch(`/api/transactions/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ categoryId }),
          })
        )
      );
      mutate();
    },
    [mutate]
  );

  const handleAdd = useCallback(
    async (payload: {
      date: string;
      merchantRaw: string;
      amount: number;
      categoryId: string;
      isIncome: boolean;
    }) => {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed");
      mutate();
    },
    [mutate]
  );

  async function handleSplit(splits: { amount: number; categoryId: string; note?: string }[]) {
    if (!splitTx) return;
    const res = await fetch(`/api/transactions/${splitTx.id}/split`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ splits }),
    });
    if (!res.ok) throw new Error("Failed to split");
    setSplitTx(null);
    mutate();
  }

  function handleExport() {
    const exportParams = new URLSearchParams(params);
    window.open(`/api/transactions/export?${exportParams}`, "_blank");
  }

  const transactions = data?.transactions ?? [];
  const normalizedTx: TransactionRowData[] = transactions.map((t: { category?: { id: string; name: string; color: string } | null; anomalyCount?: number }) => ({
    ...t,
    category: t.category ?? null,
    anomalyCount: t.anomalyCount ?? 0,
  }));

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold">Transactions</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4 mr-1" />
            Export
          </Button>
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4 mr-1" />
            Add transaction
          </Button>
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>All transactions</CardTitle>
          <CardContent className="pt-0">
            <div className="flex flex-wrap gap-2 mb-4">
              <Input
                placeholder="Search merchant..."
                value={merchantSearch}
                onChange={(e) => setMerchantSearch(e.target.value)}
                className="max-w-xs"
              />
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </CardContent>
        </CardHeader>
        <CardContent>
          {!data ? (
            <Skeleton className="h-64 w-full" />
          ) : normalizedTx.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <p>No transactions yet.</p>
              <Button className="mt-2" variant="outline" onClick={() => setAddOpen(true)}>
                Add your first transaction
              </Button>
            </div>
          ) : (
            <TransactionTable
              initialTransactions={normalizedTx}
              total={data.total}
              page={data.page}
              totalPages={data.totalPages}
              categories={categories}
              onPageChange={setPage}
              onRefresh={() => mutate()}
              onCategoryChange={handleCategoryChange}
              onBulkRecategorize={handleBulkRecategorize}
              onSplit={(tx) => setSplitTx(tx)}
            />
          )}
        </CardContent>
      </Card>
      <AddTransactionModal
        open={addOpen}
        onOpenChange={setAddOpen}
        categories={categories}
        onAdd={handleAdd}
      />
      {splitTx && (
        <SplitTransactionModal
          open={!!splitTx}
          onOpenChange={(open) => !open && setSplitTx(null)}
          transaction={{
            id: splitTx.id,
            merchantRaw: splitTx.merchantRaw,
            amount: splitTx.amount,
          }}
          categories={categories}
          onSplit={handleSplit}
        />
      )}
    </div>
  );
}
