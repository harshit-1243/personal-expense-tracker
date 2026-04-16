import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/client";

export async function requireAuth() {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  const user = data?.user ?? null;
  if (error || !user?.id) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }), user: null };
  }
  const email = user.email ?? "";
  await prisma.user.upsert({
    where: { id: user.id },
    update: { email, name: (user.user_metadata as any)?.name ?? null },
    create: { id: user.id, email, name: (user.user_metadata as any)?.name ?? null },
  });
  return { error: null, user };
}
