import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";

const PostBodySchema = z.object({
  categoryId: z.string(),
  amount: z.number().min(0),
  period: z.enum(["MONTHLY", "WEEKLY", "YEARLY"]).optional().default("MONTHLY"),
});

const PatchBodySchema = z.object({
  id: z.string(),
  amount: z.number().min(0).optional(),
  period: z.enum(["MONTHLY", "WEEKLY", "YEARLY"]).optional(),
});

export async function GET() {
  const { error, user } = await requireAuth();
  if (error) return error;
  const budgets = await prisma.budget.findMany({
    where: { userId: user.id },
    include: { category: true },
  });
  return NextResponse.json(
    budgets.map((b) => ({
      id: b.id,
      categoryId: b.categoryId,
      categoryName: b.category.name,
      amount: Number(b.amount),
      period: b.period,
    }))
  );
}

export async function POST(request: Request) {
  const { error, user } = await requireAuth();
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  const parsed = PostBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 });
  }
  try {
    const budget = await prisma.budget.upsert({
      where: {
        userId_categoryId_period: {
          userId: user.id,
          categoryId: parsed.data.categoryId,
          period: parsed.data.period,
        },
      },
      create: {
        userId: user.id,
        categoryId: parsed.data.categoryId,
        amount: parsed.data.amount,
        period: parsed.data.period,
      },
      update: { amount: parsed.data.amount },
      include: { category: true },
    });
    return NextResponse.json({
      id: budget.id,
      categoryId: budget.categoryId,
      categoryName: budget.category.name,
      amount: Number(budget.amount),
      period: budget.period,
    }, { status: 201 });
  } catch (e) {
    console.error("POST /api/budgets", e);
    return NextResponse.json({ error: "Failed to create budget" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const { error, user } = await requireAuth();
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  const parsed = PatchBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 });
  }
  const existing = await prisma.budget.findFirst({
    where: { id: parsed.data.id, userId: user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Budget not found" }, { status: 404 });
  }
  const update: { amount?: number; period?: "MONTHLY" | "WEEKLY" | "YEARLY" } = {};
  if (parsed.data.amount != null) update.amount = parsed.data.amount;
  if (parsed.data.period != null) update.period = parsed.data.period;
  const budget = await prisma.budget.update({
    where: { id: parsed.data.id },
    data: update,
    include: { category: true },
  });
  return NextResponse.json({
    id: budget.id,
    categoryId: budget.categoryId,
    categoryName: budget.category.name,
    amount: Number(budget.amount),
    period: budget.period,
  });
}

export async function DELETE(request: Request) {
  const { error, user } = await requireAuth();
  if (error) return error;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }
  const existing = await prisma.budget.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Budget not found" }, { status: 404 });
  }
  await prisma.budget.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
