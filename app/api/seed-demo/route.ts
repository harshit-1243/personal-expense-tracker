import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { subMonths, setHours, setMinutes } from "date-fns";
import { requireAuth } from "@/lib/api-auth";

function randomBetween(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}
function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export async function POST() {
  const { error, user } = await requireAuth();
  if (error) return error;
  const userId = user.id;
  const categories = await prisma.category.findMany({
    where: { OR: [{ userId: null }, { userId }] },
  });
  const categoryIds = categories.map((c) => c.id);
  const uncategorizedId = categories.find((c) => c.name === "Uncategorized")?.id ?? categoryIds[0];
  const merchantsByCategory: Record<string, string[]> = {
    Housing: ["Rent Payment", "Apartment Complex"],
    Groceries: ["WHOLE FOODS", "KROGER", "TRADER JOE"],
    Restaurants: ["CHIPOTLE", "STARBUCKS", "DOORDASH"],
    Transportation: ["SHELL OIL", "UBER", "LYFT"],
    Entertainment: ["NETFLIX", "SPOTIFY", "AMC THEATERS"],
    Shopping: ["AMAZON", "TARGET"],
    Health: ["CVS PHARMACY", "WALGREENS"],
    Subscriptions: ["NETFLIX", "APPLE.COM/BILL"],
    Utilities: ["ELECTRIC COMPANY", "WATER BILL"],
    Travel: ["AIRLINE", "HOTEL"],
    "Late Night Food": ["TACO BELL", "7-ELEVEN"],
    Uncategorized: ["ATM WITHDRAWAL", "BANK FEE"],
  };
  const categoryNames = categories.map((c) => c.name);
  const now = new Date();
  const sixMonthsAgo = subMonths(now, 6);
  const transactions: Array<{
    userId: string;
    date: Date;
    merchantRaw: string;
    merchantNormalized: string;
    amount: number;
    categoryId: string;
    isIncome: boolean;
    confidenceScore: number;
  }> = [];
  let date = new Date(sixMonthsAgo);
  let txCount = 0;
  while (date <= now && txCount < 160) {
    const txsPerDay = Math.random() < 0.5 ? 0 : Math.random() < 0.8 ? 1 : 2;
    for (let i = 0; i < txsPerDay && txCount < 160; i++) {
      const isIncome = Math.random() < 0.07;
      const categoryName = isIncome ? "Uncategorized" : pick(categoryNames);
      const cat = categories.find((c) => c.name === categoryName);
      const categoryId = cat?.id ?? uncategorizedId!;
      const merchants = merchantsByCategory[categoryName as keyof typeof merchantsByCategory];
      const merchant = merchants ? pick(merchants) : "Unknown";
      const amount = isIncome ? randomBetween(1200, 4000) : -randomBetween(10, 150);
      const hour = Math.floor(Math.random() * 24);
      const minute = Math.floor(Math.random() * 60);
      const txDate = setMinutes(setHours(new Date(date), hour), minute);
      const normalized = merchant.replace(/#\d+/gi, "").split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ") || merchant;
      transactions.push({
        userId,
        date: txDate,
        merchantRaw: merchant,
        merchantNormalized: normalized,
        amount: isIncome ? amount : -Math.abs(amount),
        categoryId,
        isIncome,
        confidenceScore: 0.7 + Math.random() * 0.28,
      });
      txCount++;
    }
    date.setDate(date.getDate() + 1);
  }
  for (const t of transactions) {
    await prisma.transaction.create({
      data: t,
    });
  }
  return NextResponse.json({ success: true, count: transactions.length });
}
