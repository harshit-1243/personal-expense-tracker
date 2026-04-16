import type { DetectedFormat } from "@/lib/parsers/detectFormat";

export interface TransactionForPrompt {
  id: string;
  merchant_normalized: string;
  amount: number;
  date: Date;
}

export interface CategoryOption {
  id: string;
  name: string;
}

export interface FewShotCorrection {
  merchantPattern: string;
  toCategoryName: string;
  count: number;
}

export function buildPrompt(
  transactions: TransactionForPrompt[],
  categories: CategoryOption[],
  fewShotCorrections: FewShotCorrection[]
): string {
  const categoryList = categories
    .map((c) => `- ${c.name} (id: ${c.id})`)
    .join("\n");

  const timeOfDay = (d: Date) => {
    const h = d.getHours();
    if (h >= 0 && h < 6) return "late_night";
    if (h >= 6 && h < 12) return "morning";
    if (h >= 12 && h < 17) return "afternoon";
    return "evening";
  };
  const dayOfWeek = (d: Date) =>
    ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getDay()];

  const txLines = transactions.map((t) => ({
    transactionId: t.id,
    merchant_normalized: t.merchant_normalized,
    amount: t.amount,
    time_of_day: timeOfDay(t.date),
    day_of_week: dayOfWeek(t.date),
  }));

  let fewShotSection = "";
  if (fewShotCorrections.length > 0) {
    fewShotSection =
      "\n\nApply these user correction rules when relevant (user has corrected these before):\n" +
      fewShotCorrections
        .slice(0, 5)
        .map(
          (r) =>
            `When you see "${r.merchantPattern}" or similar, categorize as "${r.toCategoryName}" (corrected ${r.count} times).`
        )
        .join("\n");
  }

  return `You are a transaction categorizer. For each transaction, return a JSON array with one object per transaction.

Available categories (use the exact name):
${categoryList}
${fewShotSection}

Transactions to categorize:
${JSON.stringify(txLines, null, 2)}

Return ONLY a JSON array, no other text. Each object must have:
- transactionId (string)
- category (string, exact category name from the list)
- subcategory (string or null)
- confidence (number 0-1)
- reasoning (short string)
- flags (array of strings: include "late_night" if time is after 11pm, "recurring_pattern" if same merchant appears 3+ times, "unusual_amount" if amount >2x typical for category, "first_time_merchant" if new merchant and amount >100)`;
}
