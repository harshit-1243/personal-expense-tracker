import { prisma } from "@/lib/db/client";
import { startOfWeek, subWeeks } from "date-fns";

export interface WeeklyDigest {
  totalSpentThisWeek: number;
  totalSpentLastWeek: number;
  percentChange: number;
  categoryBiggestIncrease: { name: string; change: number } | null;
  anomalyCountThisWeek: number;
  topMerchants: { merchant: string; total: number }[];
}

export async function generateWeeklyDigest(userId: string): Promise<WeeklyDigest> {
  const now = new Date();
  const thisWeekStart = startOfWeek(now, { weekStartsOn: 0 });
  const lastWeekStart = subWeeks(thisWeekStart, 1);

  const [thisWeekTx, lastWeekTx, anomalies, merchants] = await Promise.all([
    prisma.transaction.aggregate({
      where: {
        userId,
        date: { gte: thisWeekStart, lte: now },
        isIncome: false,
        parentTransactionId: null,
      },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: {
        userId,
        date: { gte: lastWeekStart, lt: thisWeekStart },
        isIncome: false,
        parentTransactionId: null,
      },
      _sum: { amount: true },
    }),
    prisma.anomaly.count({
      where: {
        transaction: { userId, date: { gte: thisWeekStart, lte: now } },
      },
    }),
    prisma.transaction.groupBy({
      by: ["merchantNormalized"],
      where: {
        userId,
        date: { gte: thisWeekStart, lte: now },
        isIncome: false,
        parentTransactionId: null,
      },
      _sum: { amount: true },
    }),
  ]);

  const totalSpentThisWeek = Math.abs(Number(thisWeekTx._sum.amount ?? 0));
  const totalSpentLastWeek = Math.abs(Number(lastWeekTx._sum.amount ?? 0));
  const percentChange =
    totalSpentLastWeek === 0
      ? 0
      : ((totalSpentThisWeek - totalSpentLastWeek) / totalSpentLastWeek) * 100;

  const thisWeekByCategory = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: {
      userId,
      date: { gte: thisWeekStart, lte: now },
      isIncome: false,
      parentTransactionId: null,
    },
    _sum: { amount: true },
  });
  const lastWeekByCategory = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: {
      userId,
      date: { gte: lastWeekStart, lt: thisWeekStart },
      isIncome: false,
      parentTransactionId: null,
    },
    _sum: { amount: true },
  });

  let categoryBiggestIncrease: { name: string; change: number } | null = null;
  const categoryMap = new Map<string, { thisWeek: number; lastWeek: number }>();
  for (const r of thisWeekByCategory) {
    const cur = categoryMap.get(r.categoryId) ?? { thisWeek: 0, lastWeek: 0 };
    cur.thisWeek = Math.abs(Number(r._sum.amount ?? 0));
    categoryMap.set(r.categoryId, cur);
  }
  for (const r of lastWeekByCategory) {
    const cur = categoryMap.get(r.categoryId) ?? { thisWeek: 0, lastWeek: 0 };
    cur.lastWeek = Math.abs(Number(r._sum.amount ?? 0));
    categoryMap.set(r.categoryId, cur);
  }
  const categories = await prisma.category.findMany({
    where: { id: { in: [...categoryMap.keys()] } },
  });
  const catNameById = new Map(categories.map((c) => [c.id, c.name]));
  let maxIncrease = 0;
  for (const [catId, amounts] of categoryMap) {
    const change = amounts.lastWeek === 0 ? amounts.thisWeek : amounts.thisWeek - amounts.lastWeek;
    if (change > maxIncrease) {
      maxIncrease = change;
      categoryBiggestIncrease = { name: catNameById.get(catId) ?? "Other", change };
    }
  }

  const topMerchants = merchants
    .map((m) => ({ merchant: m.merchantNormalized, total: Math.abs(Number(m._sum.amount ?? 0)) }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 3);

  return {
    totalSpentThisWeek,
    totalSpentLastWeek,
    percentChange,
    categoryBiggestIncrease,
    anomalyCountThisWeek: anomalies,
    topMerchants,
  };
}
