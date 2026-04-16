import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";

const PatchBodySchema = z.object({
  id: z.string(),
});

export async function GET() {
  const { error, user } = await requireAuth();
  if (error) return error;
  const anomalies = await prisma.anomaly.findMany({
    where: { acknowledged: false, transaction: { userId: user.id } },
    include: {
      transaction: { include: { category: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(
    anomalies.map((a) => ({
      id: a.id,
      type: a.type,
      severity: a.severity,
      createdAt: a.createdAt,
      transaction: a.transaction
        ? {
            id: a.transaction.id,
            date: a.transaction.date,
            merchantRaw: a.transaction.merchantRaw,
            amount: Number(a.transaction.amount),
            category: a.transaction.category,
          }
        : null,
    }))
  );
}

export async function PATCH(request: Request) {
  const { error, user } = await requireAuth();
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  const parsed = PatchBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  const existing = await prisma.anomaly.findFirst({
    where: { id: parsed.data.id, transaction: { userId: user.id } },
  });
  if (!existing) {
    return NextResponse.json({ error: "Anomaly not found" }, { status: 404 });
  }
  await prisma.anomaly.update({
    where: { id: parsed.data.id },
    data: { acknowledged: true },
  });
  return NextResponse.json({ success: true });
}
