import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";

const PostBodySchema = z.object({
  merchantPattern: z.string().min(1),
  fromCategoryId: z.string(),
  toCategoryId: z.string(),
});

export async function GET() {
  const { error, user } = await requireAuth();
  if (error) return error;
  const corrections = await prisma.userCorrection.findMany({
    where: { userId: user.id },
    include: { fromCategory: true, toCategory: true },
    orderBy: { count: "desc" },
  });
  return NextResponse.json(
    corrections.map((c) => ({
      id: c.id,
      merchantPattern: c.merchantPattern,
      fromCategoryId: c.fromCategoryId,
      fromCategoryName: c.fromCategory.name,
      toCategoryId: c.toCategoryId,
      toCategoryName: c.toCategory.name,
      count: c.count,
      lastAppliedAt: c.lastAppliedAt,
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
  const existing = await prisma.userCorrection.findFirst({
    where: {
      userId: user.id,
      merchantPattern: parsed.data.merchantPattern,
      toCategoryId: parsed.data.toCategoryId,
    },
  });
  if (existing) {
    const updated = await prisma.userCorrection.update({
      where: { id: existing.id },
      data: { count: { increment: 1 }, lastAppliedAt: new Date() },
    });
    return NextResponse.json(updated, { status: 200 });
  }
  const created = await prisma.userCorrection.create({
    data: {
      userId: user.id,
      merchantPattern: parsed.data.merchantPattern,
      fromCategoryId: parsed.data.fromCategoryId,
      toCategoryId: parsed.data.toCategoryId,
      count: 1,
    },
  });
  return NextResponse.json(created, { status: 201 });
}

export async function DELETE(request: Request) {
  const { error, user } = await requireAuth();
  if (error) return error;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }
  const existing = await prisma.userCorrection.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Rule not found" }, { status: 404 });
  }
  await prisma.userCorrection.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
