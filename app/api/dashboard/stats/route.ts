import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { startOfMonth, subMonths } from "date-fns";
import { requireAuth } from "@/lib/api-auth";

export async function GET() {
  const { error, user } = await requireAuth();
  if (error) return error;
  const userId = user.id;
  const now = new Date();
  const thisMonthStart = startOfMonth(now);
  const sixMonthsAgo = subMonths(now, 6);

  const [
    transactionsThisMonth,
    transactionsByCategory,
    spendingTrendRaw,
    budgets,
    incomeExpense,
    unacknowledgedAnomalyCount,
  ] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        userId,
        date: { gte: thisMonthStart, lte: now },
        parentTransactionId: null,
      },
      include: { category: true },
    }),
    prisma.transaction.groupBy({
      by: ["categoryId"],
      where: {
        userId,
        date: { gte: thisMonthStart, lte: now },
        isIncome: false,
        parentTransactionId: null,
      },
      _sum: { amount: true },
    }),
    prisma.transaction.groupBy({
      by: ["date"],
      where: {
        userId,
        date: { gte: sixMonthsAgo, lte: now },
        isIncome: false,
        parentTransactionId: null,
      },
      _sum: { amount: true },
    }),
    prisma.budget.findMany({
      where: { userId },
      include: { category: true },
    }),
    prisma.transaction.aggregate({
      where: {
        userId,
        date: { gte: thisMonthStart, lte: now },
        parentTransactionId: null,
      },
      _sum: { amount: true },
    }),
    prisma.anomaly.count({
      where: { acknowledged: false, transaction: { userId } },
    }),
  ]);

  const categoryIds = [...new Set(transactionsByCategory.map((r) => r.categoryId))];
  const categories = await prisma.category.findMany({
    where: { id: { in: categoryIds } },
  });
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const monthlyByCategory = transactionsByCategory.map((r) => {
    const cat = catMap.get(r.categoryId);
    return {
      categoryId: r.categoryId,
      name: cat?.name ?? "Other",
      color: cat?.color ?? "#6B7280",
      total: Math.abs(Number(r._sum.amount ?? 0)),
    };
  });

  const monthTotals: Record<string, number> = {};
  for (const r of spendingTrendRaw) {
    const monthKey = `${r.date.getFullYear()}-${String(r.date.getMonth() + 1).padStart(2, "0")}`;
    monthTotals[monthKey] = (monthTotals[monthKey] ?? 0) + Math.abs(Number(r._sum.amount ?? 0));
  }
  const spendingTrend = [];
  for (let i = 5; i >= 0; i--) {
    const d = subMonths(now, i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    spendingTrend.push({ month: key, total: monthTotals[key] ?? 0 });
  }

  const merchantTotals: Record<string, number> = {};
  for (const t of transactionsThisMonth) {
    if (t.isIncome) continue;
    const m = t.merchantNormalized;
    merchantTotals[m] = (merchantTotals[m] ?? 0) + Math.abs(Number(t.amount));
  }
  const topMerchants = Object.entries(merchantTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, total]) => ({ name, total }));

  const totalAmount = Number(incomeExpense._sum.amount ?? 0);
  const income = transactionsThisMonth.filter((t) => t.isIncome).reduce((s, t) => s + Math.abs(Number(t.amount)), 0);
  const expenses = Math.abs(totalAmount - income);
  const budgetComparison = budgets.map((b) => {
    const actual = Math.abs(
      Number(
        transactionsByCategory.find((r) => r.categoryId === b.categoryId)?._sum.amount ?? 0
      )
    );
    const budget = Number(b.amount);
    const percentage = budget > 0 ? (actual / budget) * 100 : 0;
    return {
      categoryId: b.categoryId,
      categoryName: b.category.name,
      budget,
      actual,
      percentage,
    };
  });

  return NextResponse.json({
    monthlyByCategory,
    spendingTrend,
    topMerchants,
    budgetComparison,
    cashFlow: { income, expenses, net: totalAmount },
    unacknowledgedAnomalyCount,
  });
}
