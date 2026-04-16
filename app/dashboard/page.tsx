"use client";

import useSWR from "swr";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SpendingDonut } from "@/components/charts/SpendingDonut";
import { SpendingTrend } from "@/components/charts/SpendingTrend";
import { BudgetBar } from "@/components/charts/BudgetBar";
import { AnomalyBanner } from "@/components/layout/AnomalyBanner";
import { formatCurrency } from "@/lib/utils";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

interface DashboardStats {
  monthlyByCategory: { categoryId: string; name: string; color: string; total: number }[];
  spendingTrend: { month: string; total: number }[];
  topMerchants: { name: string; total: number }[];
  budgetComparison: { categoryId: string; categoryName: string; budget: number; actual: number; percentage: number }[];
  cashFlow: { income: number; expenses: number; net: number };
  unacknowledgedAnomalyCount: number;
}

export default function DashboardPage() {
  const { data, error, isLoading } = useSWR<DashboardStats>("/api/dashboard/stats", fetcher);

  if (error) {
    return (
      <div className="p-6">
        <p className="text-destructive">Failed to load dashboard.</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your spending and budgets.</p>
      </div>

      {data && data.unacknowledgedAnomalyCount > 0 && (
        <AnomalyBanner count={data.unacknowledgedAnomalyCount} />
      )}

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      ) : data ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Income (this month)</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {formatCurrency(data.cashFlow.income)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Expenses (this month)</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{formatCurrency(data.cashFlow.expenses)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Net (this month)</CardTitle>
              </CardHeader>
              <CardContent>
                <p className={`text-2xl font-bold ${data.cashFlow.net >= 0 ? "text-green-600 dark:text-green-400" : "text-destructive"}`}>
                  {formatCurrency(data.cashFlow.net)}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardContent className="pt-6">
                <SpendingDonut data={data.monthlyByCategory} />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <SpendingTrend data={data.spendingTrend} />
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Top merchants (this month)</CardTitle>
              </CardHeader>
              <CardContent>
                {data.topMerchants.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No data</p>
                ) : (
                  <ul className="space-y-2">
                    {data.topMerchants.map((m) => (
                      <li key={m.name} className="flex justify-between text-sm">
                        <span>{m.name}</span>
                        <span className="font-mono">{formatCurrency(m.total)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <BudgetBar data={data.budgetComparison} />
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
