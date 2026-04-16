import { NextResponse } from "next/server";
import { getTransactions } from "@/lib/db/transactions";
import { getDefaultCategoryId } from "@/lib/db/categories";
import { prisma } from "@/lib/db/client";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";

const GetQuerySchema = z.object({
  page: z.coerce.number().min(1).optional().default(1),
  limit: z.coerce.number().min(1).max(100).optional().default(20),
  categoryId: z.string().optional(),
  merchantSearch: z.string().optional(),
  minAmount: z.coerce.number().optional(),
  maxAmount: z.coerce.number().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  isAnomaly: z.enum(["true", "false"]).optional(),
});

const PostBodySchema = z.object({
  date: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)),
  merchantRaw: z.string().min(1),
  amount: z.number(),
  categoryId: z.string().optional(),
  isIncome: z.boolean().optional().default(false),
});

export async function GET(request: Request) {
  const { error, user } = await requireAuth();
  if (error) return error;
  const { searchParams } = new URL(request.url);
  const parsed = GetQuerySchema.safeParse({
    page: searchParams.get("page"),
    limit: searchParams.get("limit"),
    categoryId: searchParams.get("categoryId"),
    merchantSearch: searchParams.get("merchantSearch"),
    minAmount: searchParams.get("minAmount"),
    maxAmount: searchParams.get("maxAmount"),
    startDate: searchParams.get("startDate"),
    endDate: searchParams.get("endDate"),
    isAnomaly: searchParams.get("isAnomaly"),
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query", details: parsed.error.flatten() }, { status: 400 });
  }
  const q = parsed.data;
  const filters = {
    page: q.page,
    limit: q.limit,
    categoryId: q.categoryId,
    merchantSearch: q.merchantSearch,
    minAmount: q.minAmount,
    maxAmount: q.maxAmount,
    startDate: q.startDate ? new Date(q.startDate) : undefined,
    endDate: q.endDate ? new Date(q.endDate) : undefined,
    isAnomaly: q.isAnomaly === "true" ? true : q.isAnomaly === "false" ? false : undefined,
  };
  try {
    const result = await getTransactions(user.id, filters);
    const transactions = result.transactions.map((t) => ({
      ...t,
      amount: Number(t.amount),
      category: t.category ? { id: t.category.id, name: t.category.name, color: t.category.color } : null,
      anomalyCount: t.anomalies?.length ?? 0,
      anomalies: undefined,
    }));
    return NextResponse.json({
      transactions,
      total: result.total,
      page: result.page,
      totalPages: result.totalPages,
    });
  } catch (e) {
    console.error("GET /api/transactions", e);
    return NextResponse.json({ error: "Failed to fetch transactions" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { error, user } = await requireAuth();
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  const parsed = PostBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 });
  }
  const { date, merchantRaw, amount, categoryId, isIncome } = parsed.data;
  const categoryIdFinal = categoryId ?? (await getDefaultCategoryId(user.id));
  if (!categoryIdFinal) {
    return NextResponse.json({ error: "No default category" }, { status: 400 });
  }
  const merchantNormalized = merchantRaw
    .replace(/#\d+.*$/gi, "")
    .replace(/\s+(AUSTIN|TX|CA|NY)\s*$/gi, "")
    .trim()
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ") || merchantRaw;
  const dateObj = new Date(date);
  try {
    const tx = await prisma.transaction.create({
      data: {
        userId: user.id,
        date: dateObj,
        merchantRaw,
        merchantNormalized,
        amount: isIncome ? Math.abs(amount) : -Math.abs(amount),
        categoryId: categoryIdFinal,
        isIncome,
      },
      include: { category: true },
    });
    return NextResponse.json({
      ...tx,
      amount: Number(tx.amount),
    }, { status: 201 });
  } catch (e) {
    console.error("POST /api/transactions", e);
    return NextResponse.json({ error: "Failed to create transaction" }, { status: 500 });
  }
}
