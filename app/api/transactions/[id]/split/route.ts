import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";

const PostBodySchema = z.object({
  splits: z.array(
    z.object({
      amount: z.number(),
      categoryId: z.string(),
      note: z.string().optional(),
    })
  ),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAuth();
  if (error) return error;
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const parsed = PostBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 });
  }
  const existing = await prisma.transaction.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
  }
  if (existing.parentTransactionId) {
    return NextResponse.json({ error: "Cannot split a split child" }, { status: 400 });
  }
  const totalOriginal = Math.abs(Number(existing.amount));
  const totalSplits = parsed.data.splits.reduce((s, sp) => s + Math.abs(sp.amount), 0);
  if (Math.abs(totalSplits - totalOriginal) > 0.01) {
    return NextResponse.json(
      { error: "Split amounts must equal original amount" },
      { status: 400 }
    );
  }
  try {
    await prisma.$transaction(async (tx) => {
      for (const split of parsed.data.splits) {
        await tx.transaction.create({
          data: {
            userId: user.id,
            date: existing.date,
            merchantRaw: existing.merchantRaw + (split.note ? ` (${split.note})` : ""),
            merchantNormalized: existing.merchantNormalized,
            amount: -Math.abs(split.amount),
            categoryId: split.categoryId,
            parentTransactionId: id,
            isIncome: false,
          },
        });
      }
    });
    const updated = await prisma.transaction.findMany({
      where: { OR: [{ id }, { parentTransactionId: id }] },
      include: { category: true },
    });
    return NextResponse.json(
      updated.map((t) => ({ ...t, amount: Number(t.amount) }))
    );
  } catch (e) {
    console.error("POST /api/transactions/[id]/split", e);
    return NextResponse.json({ error: "Failed to split transaction" }, { status: 500 });
  }
}
