import Papa from "papaparse";
import { detectFormat, type DetectedFormat } from "./detectFormat";
import { normalizeMerchant } from "./normalizemerchant";

export interface ParsedRow {
  date: Date;
  merchantRaw: string;
  amount: number;
  isIncome: boolean;
}

function parseAmount(val: unknown): number {
  if (typeof val === "number" && !Number.isNaN(val)) return val;
  if (typeof val === "string") {
    const cleaned = val.replace(/[$,]/g, "").trim();
    const n = parseFloat(cleaned);
    return Number.isNaN(n) ? 0 : n;
  }
  return 0;
}

function parseDate(val: unknown, format: DetectedFormat["format"]): Date {
  if (val instanceof Date && !Number.isNaN(val.getTime())) return val;
  const str = String(val ?? "").trim();
  const d = new Date(str);
  if (!Number.isNaN(d.getTime())) return d;
  const [m, day, y] = str.split(/[/-]/);
  if (m && day && y) {
    const d2 = new Date(parseInt(y, 10), parseInt(m, 10) - 1, parseInt(day, 10));
    if (!Number.isNaN(d2.getTime())) return d2;
  }
  return new Date();
}

export function parseCSV(csvText: string): { rows: ParsedRow[]; format: DetectedFormat; headers: string[] } {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  const headers = parsed.meta.fields ?? [];
  if (headers.length === 0) {
    return { rows: [], format: detectFormat([]), headers: [] };
  }

  const format = detectFormat(headers);
  const rows: ParsedRow[] = [];

  for (const row of parsed.data) {
    const dateVal = row[format.dateColumn];
    const merchantVal = row[format.merchantColumn] ?? row[format.merchantColumn] ?? "";
    let amount = 0;
    let isIncome = false;

    if (format.format === "capitalone" && format.creditColumn) {
      const debit = parseAmount(row[format.amountColumn]);
      const credit = parseAmount(row[format.creditColumn]);
      if (credit > 0) {
        amount = credit;
        isIncome = true;
      } else {
        amount = -debit;
      }
    } else {
      const rawAmount = parseAmount(row[format.amountColumn]);
      if (rawAmount < 0) {
        amount = rawAmount;
        isIncome = true;
      } else {
        amount = -Math.abs(rawAmount);
      }
    }

    const date = parseDate(dateVal, format.format);
    const merchantRaw = String(merchantVal).trim() || "Unknown";
    rows.push({
      date,
      merchantRaw,
      amount,
      isIncome,
    });
  }

  return {
    rows: rows.map((r) => ({
      ...r,
      merchantRaw: r.merchantRaw,
    })),
    format,
    headers,
  };
}

export function normalizeParsedRow(row: ParsedRow): ParsedRow & { merchantNormalized: string } {
  return {
    ...row,
    merchantNormalized: normalizeMerchant(row.merchantRaw),
  };
}
