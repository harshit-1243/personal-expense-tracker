import { NextResponse } from "next/server";
import { getTransactions } from "@/lib/db/transactions";
import { format } from "date-fns";
import { requireAuth } from "@/lib/api-auth";

export async function GET(request: Request) {
  const { error, user } = await requireAuth();
  if (error) return error;
  const { searchParams } = new URL(request.url);
  const filters = {
    page: 1,
    limit: 10000,
    categoryId: searchParams.get("categoryId") ?? undefined,
    merchantSearch: searchParams.get("merchantSearch") ?? undefined,
    minAmount: searchParams.get("minAmount") ? Number(searchParams.get("minAmount")) : undefined,
    maxAmount: searchParams.get("maxAmount") ? Number(searchParams.get("maxAmount")) : undefined,
    startDate: searchParams.get("startDate") ? new Date(searchParams.get("startDate")!) : undefined,
    endDate: searchParams.get("endDate") ? new Date(searchParams.get("endDate")!) : undefined,
  };
  const { transactions } = await getTransactions(user.id, filters);
  const headers = ["Date", "Merchant", "Amount", "Category", "Is Income"];
  const rows = transactions.map((t) => [
    format(t.date, "yyyy-MM-dd"),
    t.merchantRaw,
    String(t.amount),
    t.category?.name ?? "",
    t.isIncome ? "Yes" : "No",
  ]);
  const csv = [headers.join(","), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))].join("\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": "attachment; filename=transactions.csv",
    },
  });
}
