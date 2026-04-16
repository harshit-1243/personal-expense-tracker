export type CSVFormat = "chase" | "bofa" | "capitalone" | "generic";

export interface DetectedFormat {
  format: CSVFormat;
  dateColumn: string;
  merchantColumn: string;
  amountColumn: string;
  creditColumn?: string;
}

function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/\s+/g, " ");
}

export function detectFormat(headers: string[]): DetectedFormat {
  const normalized = headers.map(normalizeHeader);

  if (
    normalized.some((h) => h.includes("transaction date")) &&
    normalized.some((h) => h === "description") &&
    normalized.some((h) => h === "amount")
  ) {
    return {
      format: "chase",
      dateColumn: headers[normalized.findIndex((h) => h.includes("transaction date"))] ?? "Transaction Date",
      merchantColumn: headers[normalized.findIndex((h) => h === "description")] ?? "Description",
      amountColumn: headers[normalized.findIndex((h) => h === "amount")] ?? "Amount",
    };
  }

  if (
    normalized.some((h) => h === "date") &&
    normalized.some((h) => h === "payee") &&
    normalized.some((h) => h === "amount")
  ) {
    return {
      format: "bofa",
      dateColumn: headers[normalized.findIndex((h) => h === "date")] ?? "Date",
      merchantColumn: headers[normalized.findIndex((h) => h === "payee")] ?? "Payee",
      amountColumn: headers[normalized.findIndex((h) => h === "amount")] ?? "Amount",
    };
  }

  if (
    normalized.some((h) => h.includes("transaction date")) &&
    normalized.some((h) => h === "description") &&
    (normalized.some((h) => h === "debit") || normalized.some((h) => h === "credit"))
  ) {
    const debitIdx = normalized.findIndex((h) => h === "debit");
    const creditIdx = normalized.findIndex((h) => h === "credit");
    return {
      format: "capitalone",
      dateColumn: headers[normalized.findIndex((h) => h.includes("transaction date"))] ?? "Transaction Date",
      merchantColumn: headers[normalized.findIndex((h) => h === "description")] ?? "Description",
      amountColumn: debitIdx >= 0 ? headers[debitIdx]! : "Debit",
      creditColumn: creditIdx >= 0 ? headers[creditIdx] : undefined,
    };
  }

  const dateCandidates = ["date", "transaction date", "posting date", "trans date"];
  const merchantCandidates = ["description", "payee", "merchant", "name", "details"];
  const amountCandidates = ["amount", "debit", "credit", "total"];

  const dateCol = headers.find((h) =>
    dateCandidates.some((c) => normalizeHeader(h).includes(c))
  );
  const merchantCol = headers.find((h) =>
    merchantCandidates.some((c) => normalizeHeader(h).includes(c))
  );
  const amountCol = headers.find((h) =>
    amountCandidates.some((c) => normalizeHeader(h).includes(c))
  );

  return {
    format: "generic",
    dateColumn: dateCol ?? headers[0] ?? "Date",
    merchantColumn: merchantCol ?? headers[1] ?? "Description",
    amountColumn: amountCol ?? headers[2] ?? "Amount",
  };
}
