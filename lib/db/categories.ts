import { prisma } from "./client";

export async function getCategoriesForUser(userId: string) {
  return prisma.category.findMany({
    where: { OR: [{ userId: null }, { userId }] },
    orderBy: { name: "asc" },
  });
}

export async function getCategoryById(id: string) {
  return prisma.category.findUnique({
    where: { id },
  });
}

export async function getDefaultCategoryId(userId: string): Promise<string | null> {
  const uncategorized = await prisma.category.findFirst({
    where: { name: "Uncategorized", userId: null },
  });
  return uncategorized?.id ?? null;
}
