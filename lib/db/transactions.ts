import { prisma } from "./client";
import type { Prisma } from "@prisma/client";

export interface TransactionFilters {
  page?: number;
  limit?: number;
  categoryId?: string;
  merchantSearch?: string;
  minAmount?: number;
  maxAmount?: number;
  startDate?: Date;
  endDate?: Date;
  isAnomaly?: boolean;
}

export async function getTransactions(
  userId: string,
  filters: TransactionFilters
) {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(100, Math.max(1, filters.limit ?? 20));
  const skip = (page - 1) * limit;

  const where: Prisma.TransactionWhereInput = { userId };

  if (filters.categoryId) where.categoryId = filters.categoryId;
  if (filters.merchantSearch) {
    where.OR = [
      { merchantRaw: { contains: filters.merchantSearch, mode: "insensitive" } },
      { merchantNormalized: { contains: filters.merchantSearch, mode: "insensitive" } },
    ];
  }
  if (filters.minAmount != null || filters.maxAmount != null) {
    where.amount = {};
    if (filters.minAmount != null) (where.amount as Record<string, number>).gte = filters.minAmount;
    if (filters.maxAmount != null) (where.amount as Record<string, number>).lte = filters.maxAmount;
  }
  if (filters.startDate != null || filters.endDate != null) {
    where.date = {};
    if (filters.startDate != null) (where.date as Record<string, Date>).gte = filters.startDate;
    if (filters.endDate != null) (where.date as Record<string, Date>).lte = filters.endDate;
  }
  if (filters.isAnomaly != null) where.isAnomaly = filters.isAnomaly;

  const [transactions, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include: {
        category: true,
        anomalies: { where: { acknowledged: false } },
      },
      orderBy: { date: "desc" },
      skip,
      take: limit,
    }),
    prisma.transaction.count({ where }),
  ]);

  return {
    transactions,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getTransactionById(id: string, userId: string) {
  return prisma.transaction.findFirst({
    where: { id, userId },
    include: { category: true, anomalies: true },
  });
}

export async function getTransactionsByIds(ids: string[], userId: string) {
  return prisma.transaction.findMany({
    where: { id: { in: ids }, userId },
    include: { category: true },
  });
}

export async function getRollingAverageByCategory(
  userId: string,
  categoryId: string,
  beforeDate: Date,
  windowDays: number
): Promise<number> {
  const start = new Date(beforeDate);
  start.setDate(start.getDate() - windowDays);
  const result = await prisma.transaction.aggregate({
    where: {
      userId,
      categoryId,
      date: { gte: start, lt: beforeDate },
      isIncome: false,
      parentTransactionId: null,
    },
    _avg: { amount: true },
    _count: true,
  });
  const avg = result._avg.amount;
  if (avg == null || result._count === 0) return 0;
  return Math.abs(Number(avg));
}

export async function getMerchantCount(
  userId: string,
  merchantNormalized: string
): Promise<number> {
  const count = await prisma.transaction.count({
    where: {
      userId,
      merchantNormalized: { equals: merchantNormalized, mode: "insensitive" },
    },
  });
  return count;
}

export async function getFirstSeenMerchants(userId: string): Promise<Set<string>> {
  const rows = await prisma.transaction.findMany({
    where: { userId },
    select: { merchantNormalized: true },
    distinct: ["merchantNormalized"],
  });
  return new Set(rows.map((r) => r.merchantNormalized.toLowerCase()));
}
