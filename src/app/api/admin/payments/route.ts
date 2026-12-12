import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/supabase/require-owner";

export async function GET(request: NextRequest) {
  const admin = await requireOwner(request);
  if (!admin) return NextResponse.json({ error: "Owner access required." }, { status: 403 });

  const { data: payments, error } = await admin
    .from("payments")
    .select("id,order_id,amount_paise,utr,screenshot_path,status,reject_reason,submitted_at,verified_at,verified_by,orders(order_code,user_id,profiles(full_name,mobile))")
    .order("submitted_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const withScreenshots = await Promise.all((payments || []).map(async (payment) => {
    let screenshotUrl = "";
    if (payment.screenshot_path) {
      const signed = await admin.storage.from("payment-screenshots").createSignedUrl(payment.screenshot_path, 300);
      screenshotUrl = signed.data?.signedUrl || "";
    }
    return { ...payment, screenshot_url: screenshotUrl };
  }));
  return NextResponse.json({ payments: withScreenshots });
}

export async function POST(request: NextRequest) {
  const admin = await requireOwner(request);
  if (!admin) return NextResponse.json({ error: "Owner access required." }, { status: 403 });

  const body = await request.json();
  const paymentId = String(body.paymentId || "");
  const action = body.action;
  if (!paymentId || !["confirm", "reject"].includes(action)) {
    return NextResponse.json({ error: "Invalid payment action." }, { status: 400 });
  }

  const token = request.headers.get("authorization")?.replace("Bearer ", "") || "";
  const { data: identity } = await admin.auth.getUser(token);
  if (!identity.user) return NextResponse.json({ error: "Session expired." }, { status: 401 });

  const { data: payment } = await admin.from("payments").select("order_id,status").eq("id", paymentId).single();
  if (!payment) return NextResponse.json({ error: "Payment record not found." }, { status: 404 });

  if (action === "confirm") {
    await admin.from("payments").update({ status: "confirmed", verified_by: identity.user.id, verified_at: new Date().toISOString(), reject_reason: null }).eq("id", paymentId);
    await admin.from("orders").update({ status: "paid", payment_status: "confirmed" }).eq("id", payment.order_id);
    await admin.from("order_status_log").insert({ order_id: payment.order_id, from_status: "payment_submitted", to_status: "paid", changed_by: identity.user.id, note: "UPI payment confirmed" });
  } else {
    const reason = String(body.reason || "Payment rejected").slice(0, 300);
    await admin.from("payments").update({ status: "rejected", reject_reason: reason, verified_by: identity.user.id, verified_at: new Date().toISOString() }).eq("id", paymentId);
    await admin.from("orders").update({ status: "awaiting_payment", payment_status: "rejected" }).eq("id", payment.order_id);
  }
  return NextResponse.json({ message: action === "confirm" ? "Payment confirmed." : "Payment rejected." });
}
