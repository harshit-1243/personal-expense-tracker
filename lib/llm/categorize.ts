import Anthropic from "@anthropic-ai/sdk";
import { prisma } from "@/lib/db/client";
import { getCategoriesForUser } from "@/lib/db/categories";
import { getTransactionsByIds } from "@/lib/db/transactions";
import { buildPrompt } from "./prompt";
import { getCachedCategory, setCachedCategory } from "./cache";
import type { TransactionForPrompt } from "./prompt";

const BATCH_SIZE = 20;
const MODEL = "claude-sonnet-4-6";

export interface CategorizationResult {
  transactionId: string;
  categoryId: string;
  subcategory: string | null;
  confidence: number;
  reasoning: string | null;
  flags: string[];
}

function extractJsonArray(text: string): unknown[] {
  const trimmed = text.trim();
  const start = trimmed.indexOf("[");
  const end = trimmed.lastIndexOf("]");
  if (start === -1 || end === -1 || end <= start) return [];
  try {
    const parsed = JSON.parse(trimmed.slice(start, end + 1));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function categorizeBatch(
  transactionIds: string[],
  userId: string
): Promise<CategorizationResult[]> {
  const categories = await getCategoriesForUser(userId);
  const categoryByName = new Map(categories.map((c) => [c.name, c]));
  const uncategorizedId = categories.find((c) => c.name === "Uncategorized")?.id ?? categories[0]!.id;

  const corrections = await prisma.userCorrection.findMany({
    where: { userId },
    include: { toCategory: true },
    orderBy: { count: "desc" },
    take: 10,
  });

  const fewShot = corrections.map((r) => ({
    merchantPattern: r.merchantPattern,
    toCategoryName: r.toCategory.name,
    count: r.count,
  }));

  const transactions = await getTransactionsByIds(transactionIds, userId);
  const txMap = new Map(transactions.map((t) => [t.id, t]));

  const toProcess: Array<{ id: string; tx: (typeof transactions)[0] }> = [];
  const results: CategorizationResult[] = [];

  for (const id of transactionIds) {
    const tx = txMap.get(id);
    if (!tx) continue;
    const correction = corrections.find(
      (c) => c.count >= 2 && tx.merchantNormalized.toLowerCase().includes(c.merchantPattern.toLowerCase())
    );
    if (correction) {
      results.push({
        transactionId: id,
        categoryId: correction.toCategoryId,
        subcategory: null,
        confidence: 1,
        reasoning: "Applied user correction rule",
        flags: [],
      });
      continue;
    }
    const cached = getCachedCategory(tx.merchantNormalized);
    if (cached) {
      results.push({
        transactionId: id,
        categoryId: cached.categoryId,
        subcategory: cached.subcategory,
        confidence: 0.95,
        reasoning: "Cache hit",
        flags: [],
      });
      continue;
    }
    toProcess.push({ id, tx });
  }

  for (let i = 0; i < toProcess.length; i += BATCH_SIZE) {
    const batch = toProcess.slice(i, i + BATCH_SIZE);
    const forPrompt: TransactionForPrompt[] = batch.map(({ id, tx }) => ({
      id,
      merchant_normalized: tx.merchantNormalized,
      amount: Number(tx.amount),
      date: tx.date,
    }));
    const categoryOptions = categories.map((c) => ({ id: c.id, name: c.name }));
    const promptText = buildPrompt(forPrompt, categoryOptions, fewShot);

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      for (const { id, tx } of batch) {
        results.push({
          transactionId: id,
          categoryId: uncategorizedId,
          subcategory: null,
          confidence: 0,
          reasoning: "No API key",
          flags: [],
        });
      }
      continue;
    }

    const anthropic = new Anthropic({ apiKey });
    try {
      const msg = await anthropic.messages.create({
        model: MODEL,
        max_tokens: 2048,
        temperature: 0,
        system: "You respond only with a valid JSON array. No markdown, no explanation.",
        messages: [{ role: "user", content: promptText }],
      });
      const textContent = msg.content.find((c) => c.type === "text");
      const text = textContent && textContent.type === "text" ? textContent.text : "";
      const arr = extractJsonArray(text);
      for (const item of arr) {
        const o = item as Record<string, unknown>;
        const transactionId = String(o.transactionId ?? "");
        const categoryName = String(o.category ?? "Uncategorized");
        const cat = categoryByName.get(categoryName) ?? categories.find((c) => c.name === "Uncategorized");
        const categoryId = cat?.id ?? uncategorizedId;
        const subcategory = o.subcategory != null ? String(o.subcategory) : null;
        const confidence = typeof o.confidence === "number" ? o.confidence : 0.5;
        const reasoning = o.reasoning != null ? String(o.reasoning) : null;
        const flags = Array.isArray(o.flags) ? (o.flags as string[]) : [];
        results.push({
          transactionId,
          categoryId,
          subcategory,
          confidence,
          reasoning,
          flags,
        });
        const tx = txMap.get(transactionId);
        if (tx) setCachedCategory(tx.merchantNormalized, categoryId, subcategory);
      }
      for (const { id } of batch) {
        if (!results.some((r) => r.transactionId === id)) {
          results.push({
            transactionId: id,
            categoryId: uncategorizedId,
            subcategory: null,
            confidence: 0,
            reasoning: "Parse fallback",
            flags: [],
          });
        }
      }
    } catch (err) {
      console.error("Claude categorize error:", err);
      for (const { id } of batch) {
        results.push({
          transactionId: id,
          categoryId: uncategorizedId,
          subcategory: null,
          confidence: 0,
          reasoning: "LLM error",
          flags: [],
        });
      }
    }
  }

  return results;
}
