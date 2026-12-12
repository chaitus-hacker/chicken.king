import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { isIndianMobile, toInternalEmail } from "@/lib/auth/mobile";

export async function POST(request: NextRequest) {
  const bearer = request.headers.get("authorization")?.replace("Bearer ", "");
  if (!bearer) return NextResponse.json({ error: "Sign in as the owner first." }, { status: 401 });
  const admin = getAdminClient();
  const { data: identity } = await admin.auth.getUser(bearer);
  if (!identity.user) return NextResponse.json({ error: "Your session is invalid." }, { status: 401 });
  const { data: owner } = await admin.from("profiles").select("role").eq("id", identity.user.id).single();
  if (owner?.role !== "owner") return NextResponse.json({ error: "Only the owner can create workers." }, { status: 403 });
  const body = await request.json(); const mobile = String(body.mobile || "").replace(/\D/g, ""); const password = String(body.password || ""); const fullName = String(body.fullName || "").trim();
  if (!fullName || !isIndianMobile(mobile) || password.length < 6) return NextResponse.json({ error: "Enter worker name, a valid mobile number, and a password of at least 6 characters." }, { status: 400 });
  const { data, error } = await admin.auth.admin.createUser({ email: toInternalEmail(mobile), password, email_confirm: true, app_metadata: { role: "worker" }, user_metadata: { full_name: fullName, mobile } });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await admin.from("profiles").update({ can_verify_payments: body.canVerifyPayments === true }).eq("id", data.user.id);
  return NextResponse.json({ id: data.user.id, message: "Worker account created." }, { status: 201 });
}

export async function PUT(request: NextRequest) {
  const bearer = request.headers.get("authorization")?.replace("Bearer ", "");
  if (!bearer) return NextResponse.json({ error: "Sign in as the owner first." }, { status: 401 });
  const admin = getAdminClient();
  const { data: identity } = await admin.auth.getUser(bearer);
  if (!identity.user) return NextResponse.json({ error: "Your session is invalid." }, { status: 401 });
  const { data: owner } = await admin.from("profiles").select("role").eq("id", identity.user.id).single();
  if (owner?.role !== "owner") return NextResponse.json({ error: "Only the owner can manage workers." }, { status: 403 });

  const body = await request.json();
  const workerId = String(body.workerId || "");
  if (!workerId) return NextResponse.json({ error: "Worker is required." }, { status: 400 });
  if (body.canVerifyPayments !== undefined) {
    await admin.from("profiles").update({ can_verify_payments: body.canVerifyPayments === true }).eq("id", workerId);
  }
  if (body.password) {
    if (String(body.password).length < 6) return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    const { error } = await admin.auth.admin.updateUserById(workerId, { password: String(body.password) });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ message: "Worker updated." });
}
