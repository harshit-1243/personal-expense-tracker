import { prisma } from "@/lib/db/client";
import { getRollingAverageByCategory, getMerchantCount } from "@/lib/db/transactions";
import { AnomalyType, AnomalySeverity } from "@prisma/client";
import { subDays } from "date-fns";

const ROLLING_DAYS = 90;
const HIGH_SPEND_MULTIPLIER = 2.5;
const NEW_MERCHANT_MIN_AMOUNT = 100;

interface TransactionInput {
  id: string;
  amount: number;
  categoryId: string;
  merchantNormalized: string;
  date: Date;
  userId: string;
}

export async function detectAnomalies(
  userId: string,
  transactions: TransactionInput[]
): Promise<{ id: string; transactionId: string; type: AnomalyType; severity: AnomalySeverity }[]> {
  const created: { id: string; transactionId: string; type: AnomalyType; severity: AnomalySeverity }[] = [];
  const absAmount = (a: number) => Math.abs(a);

  for (const tx of transactions) {
    if (tx.amount >= 0) continue;
    const amount = absAmount(tx.amount);
    const avg = await getRollingAverageByCategory(
      userId,
      tx.categoryId,
      tx.date,
      ROLLING_DAYS
    );
    if (avg > 0 && amount > avg * HIGH_SPEND_MULTIPLIER) {
      const existing = await prisma.anomaly.findFirst({
        where: { transactionId: tx.id, type: AnomalyType.HIGH_SPEND },
      });
      if (!existing) {
        const severity =
          amount > avg * 5 ? AnomalySeverity.HIGH : amount > avg * 3.5 ? AnomalySeverity.MEDIUM : AnomalySeverity.LOW;
        const a = await prisma.anomaly.create({
          data: {
            transactionId: tx.id,
            type: AnomalyType.HIGH_SPEND,
            severity,
          },
        });
        created.push({ id: a.id, transactionId: tx.id, type: a.type, severity: a.severity });
      }
    }
    if (amount >= NEW_MERCHANT_MIN_AMOUNT) {
      const count = await getMerchantCount(userId, tx.merchantNormalized);
      if (count <= 1) {
        const existing = await prisma.anomaly.findFirst({
          where: { transactionId: tx.id, type: AnomalyType.NEW_MERCHANT },
        });
        if (!existing) {
          const a = await prisma.anomaly.create({
            data: {
              transactionId: tx.id,
              type: AnomalyType.NEW_MERCHANT,
              severity: amount > 500 ? AnomalySeverity.HIGH : amount > 200 ? AnomalySeverity.MEDIUM : AnomalySeverity.LOW,
            },
          });
          created.push({ id: a.id, transactionId: tx.id, type: a.type, severity: a.severity });
        }
      }
    }
  }

  return created;
}
