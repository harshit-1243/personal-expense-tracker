import { NextResponse } from "next/server";
import { getCategoriesForUser } from "@/lib/db/categories";
import { requireAuth } from "@/lib/api-auth";

export async function GET() {
  const { error, user } = await requireAuth();
  if (error) return error;
  const categories = await getCategoriesForUser(user.id);
  return NextResponse.json(
    categories.map((c) => ({ id: c.id, name: c.name, color: c.color }))
  );
}
