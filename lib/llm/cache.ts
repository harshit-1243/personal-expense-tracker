const merchantCache = new Map<string, { categoryId: string; subcategory: string | null }>();

function hashMerchant(merchantNormalized: string): string {
  return merchantNormalized.toLowerCase().trim().replace(/\s+/g, " ");
}

export function getCachedCategory(merchantNormalized: string): { categoryId: string; subcategory: string | null } | null {
  const key = hashMerchant(merchantNormalized);
  return merchantCache.get(key) ?? null;
}

export function setCachedCategory(
  merchantNormalized: string,
  categoryId: string,
  subcategory: string | null
): void {
  const key = hashMerchant(merchantNormalized);
  merchantCache.set(key, { categoryId, subcategory });
}

export function clearCache(): void {
  merchantCache.clear();
}
