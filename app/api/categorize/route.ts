import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { categorizeBatch } from "@/lib/llm/categorize";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";

const PostBodySchema = z.object({
  transactionIds: z.array(z.string()).min(1).max(100),
});

export async function POST(request: Request) {
  const { error, user } = await requireAuth();
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  const parsed = PostBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 });
  }
  try {
    const results = await categorizeBatch(parsed.data.transactionIds, user.id);
    for (const r of results) {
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
    return NextResponse.json({ success: true, count: results.length });
  } catch (e) {
    console.error("POST /api/categorize", e);
    return NextResponse.json({ error: "Categorization failed" }, { status: 500 });
  }
}
