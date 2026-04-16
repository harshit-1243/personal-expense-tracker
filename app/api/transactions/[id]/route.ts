import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";

const PatchBodySchema = z.object({
  categoryId: z.string().optional(),
  isIncome: z.boolean().optional(),
  subcategory: z.string().nullable().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAuth();
  if (error) return error;
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const parsed = PatchBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 });
  }
  const existing = await prisma.transaction.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
  }
  const update: { categoryId?: string; isIncome?: boolean; subcategory?: string | null } = {};
  if (parsed.data.categoryId != null) update.categoryId = parsed.data.categoryId;
  if (parsed.data.isIncome != null) update.isIncome = parsed.data.isIncome;
  if (parsed.data.subcategory !== undefined) update.subcategory = parsed.data.subcategory;
  try {
    const tx = await prisma.transaction.update({
      where: { id },
      data: update,
      include: { category: true },
    });
    return NextResponse.json({ ...tx, amount: Number(tx.amount) });
  } catch (e) {
    console.error("PATCH /api/transactions/[id]", e);
    return NextResponse.json({ error: "Failed to update transaction" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAuth();
  if (error) return error;
  const { id } = await params;
  const existing = await prisma.transaction.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
  }
  try {
    await prisma.transaction.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("DELETE /api/transactions/[id]", e);
    return NextResponse.json({ error: "Failed to delete transaction" }, { status: 500 });
  }
}
