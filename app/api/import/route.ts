import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { getDefaultCategoryId } from "@/lib/db/categories";
import { normalizeMerchant } from "@/lib/parsers/normalizemerchant";
import { categorizeBatch } from "@/lib/llm/categorize";
import { detectAnomalies } from "@/lib/anomaly/detect";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";

const ImportRowSchema = z.object({
  date: z.string().or(z.coerce.date()),
  merchantRaw: z.string(),
  amount: z.number(),
  isIncome: z.boolean().optional().default(false),
});

const PostBodySchema = z.object({
  rows: z.array(ImportRowSchema),
  filename: z.string(),
});

export async function POST(request: Request) {
  const { error, user } = await requireAuth();
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  const parsed = PostBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 });
  }
  const defaultCategoryId = await getDefaultCategoryId(user.id);
  if (!defaultCategoryId) {
    return NextResponse.json({ error: "No default category" }, { status: 400 });
  }

  const sessionRecord = await prisma.importSession.create({
    data: {
      userId: user.id,
      filename: parsed.data.filename,
      rowCount: parsed.data.rows.length,
      successCount: 0,
      status: "PROCESSING",
    },
  });

  try {
    const existingKeys = new Set<string>();
    const existing = await prisma.transaction.findMany({
      where: { userId: user.id },
      select: { date: true, merchantRaw: true, amount: true },
    });
    for (const t of existing) {
      existingKeys.add(`${t.date.toISOString().slice(0, 10)}|${t.merchantRaw}|${t.amount}`);
    }

    const toInsert: Array<{
      userId: string;
      date: Date;
      merchantRaw: string;
      merchantNormalized: string;
      amount: number;
      categoryId: string;
      isIncome: boolean;
    }> = [];
    for (const row of parsed.data.rows) {
      const date = typeof row.date === "string" ? new Date(row.date) : row.date;
      const key = `${date.toISOString().slice(0, 10)}|${row.merchantRaw}|${row.amount}`;
      if (existingKeys.has(key)) continue;
      existingKeys.add(key);
      toInsert.push({
        userId: user.id,
        date,
        merchantRaw: row.merchantRaw,
        merchantNormalized: normalizeMerchant(row.merchantRaw),
        amount: row.isIncome ? Math.abs(row.amount) : -Math.abs(row.amount),
        categoryId: defaultCategoryId,
        isIncome: row.isIncome,
      });
    }

    const inserted: string[] = [];
    for (const row of toInsert) {
      const tx = await prisma.transaction.create({
        data: row,
      });
      inserted.push(tx.id);
    }

    const categoryResults = inserted.length > 0 ? await categorizeBatch(inserted, user.id) : [];
    for (const r of categoryResults) {
      await prisma.transaction.update({
        where: { id: r.transactionId },
        data: {
          categoryId: r.categoryId,
          subcategory: r.subcategory,
          confidenceScore: r.confidence,
          llmReasoning: r.reasoning,
        },
      });
    }

    const insertedTx = await prisma.transaction.findMany({
      where: { id: { in: inserted } },
    });
    const anomalyInput = insertedTx.map((t) => ({
      id: t.id,
      amount: Number(t.amount),
      categoryId: t.categoryId,
      merchantNormalized: t.merchantNormalized,
      date: t.date,
      userId: user.id,
    }));
    await detectAnomalies(user.id, anomalyInput);

    await prisma.importSession.update({
      where: { id: sessionRecord.id },
      data: { successCount: inserted.length, status: "COMPLETE" },
    });

    return NextResponse.json({
      success: true,
      totalRows: parsed.data.rows.length,
      imported: inserted.length,
      skipped: parsed.data.rows.length - inserted.length,
    });
  } catch (e) {
    console.error("POST /api/import", e);
    await prisma.importSession.update({
      where: { id: sessionRecord.id },
      data: { status: "FAILED" },
    });
    return NextResponse.json({ error: "Import failed" }, { status: 500 });
  }
}
