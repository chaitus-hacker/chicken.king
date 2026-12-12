import { NextRequest } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
export async function requireOwner(request: NextRequest) {
  const token = request.headers.get("authorization")?.replace("Bearer ", ""); if (!token) return null;
  const admin = getAdminClient(); const { data: identity } = await admin.auth.getUser(token); if (!identity.user) return null;
  const { data: profile } = await admin.from("profiles").select("role").eq("id", identity.user.id).single();
  return profile?.role === "owner" ? admin : null;
}
