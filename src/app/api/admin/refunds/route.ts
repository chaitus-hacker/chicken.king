import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/supabase/require-owner";
import { getAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  const admin = await requireOwner(request);
  if (!admin) return NextResponse.json({ error: "Owner access required." }, { status: 403 });
  const body = await request.json();
  const orderId = String(body.orderId || "");
  if (!orderId) return NextResponse.json({ error: "Order is required." }, { status: 400 });

  const token = request.headers.get("authorization")?.replace("Bearer ", "") || "";
  const { data: identity } = await getAdminClient().auth.getUser(token);
  if (!identity.user) return NextResponse.json({ error: "Session expired." }, { status: 401 });

  await admin.from("refunds").insert({
    order_id: orderId,
    refund_utr: String(body.refundUtr || "").trim() || null,
    note: String(body.note || "").slice(0, 500),
    created_by: identity.user.id,
  });
  await admin.from("orders").update({ status: "refunded", payment_status: "refunded", refund_status: "sent" }).eq("id", orderId);
  await admin.from("order_status_log").insert({ order_id: orderId, to_status: "refunded", changed_by: identity.user.id, note: "Manual refund recorded" });
  return NextResponse.json({ message: "Refund recorded." });
}
