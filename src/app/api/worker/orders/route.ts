import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";

async function staff(request: NextRequest) {
  const token = request.headers.get("authorization")?.replace("Bearer ", "") || "";
  if (!token) return null;
  const admin = getAdminClient();
  const { data: identity } = await admin.auth.getUser(token);
  if (!identity.user) return null;
  const { data: profile } = await admin.from("profiles").select("id,role,can_verify_payments").eq("id", identity.user.id).single();
  if (!profile || !["owner", "worker"].includes(profile.role)) return null;
  return { admin, profile };
}

export async function GET(request: NextRequest) {
  const result = await staff(request);
  if (!result) return NextResponse.json({ error: "Worker or owner access required." }, { status: 403 });
  const { admin } = result;
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await admin
    .from("orders")
    .select("*,order_items(*),deliveries(*),profiles(full_name,mobile)")
    .gte("created_at", `${today}T00:00:00.000Z`)
    .neq("status", "cancelled")
    .neq("status", "awaiting_payment")
    .neq("status", "payment_submitted")
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ orders: data || [] });
}

export async function POST(request: NextRequest) {
  const result = await staff(request);
  if (!result) return NextResponse.json({ error: "Worker or owner access required." }, { status: 403 });
  const { admin, profile } = result;
  const body = await request.json();
  const orderId = String(body.orderId || "");
  const action = String(body.action || "");
  if (!orderId) return NextResponse.json({ error: "Order is required." }, { status: 400 });

  const { data: order } = await admin.from("orders").select("status,payment_status").eq("id", orderId).single();
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (order.payment_status !== "confirmed" && action !== "cancel") {
    return NextResponse.json({ error: "Unconfirmed payment orders cannot enter preparation." }, { status: 403 });
  }

  let status = "";
  let note = "";
  if (action === "accept") { status = "paid"; note = "Order accepted"; }
  if (action === "prepare") { status = "preparing"; note = "Preparation started"; }
  if (action === "ready") { status = "ready"; note = "Order ready"; }
  if (action === "out") { status = "out_for_delivery"; note = "Out for delivery"; }
  if (action === "cancel") { status = "cancelled"; note = String(body.reason || "Cancelled by worker"); }
  if (status) {
    const update: Record<string, unknown> = { status, cancellation_reason: action === "cancel" ? note : null };
    if (action === "accept") { update.locked_by = profile.id; update.locked_at = new Date().toISOString(); }
    await admin.from("orders").update(update).eq("id", orderId);
    await admin.from("order_status_log").insert({ order_id: orderId, from_status: order.status, to_status: status, changed_by: profile.id, note });
  }

  if (action === "book") {
    const fare = Number(body.porterFare) * 100;
    if (!Number.isFinite(fare) || fare < 0) return NextResponse.json({ error: "Enter a valid Porter fare." }, { status: 400 });
    await admin.from("deliveries").upsert({
      order_id: orderId,
      driver_name: String(body.driverName || "").trim(),
      driver_phone: String(body.driverPhone || "").replace(/\D/g, ""),
      ride_id: String(body.rideId || "").trim(),
      porter_fare_paise: Math.round(fare),
      booked_at: new Date().toISOString(),
    }, { onConflict: "order_id" });
    await admin.from("orders").update({ status: "out_for_delivery" }).eq("id", orderId);
    await admin.from("order_status_log").insert({ order_id: orderId, from_status: order.status, to_status: "out_for_delivery", changed_by: profile.id, note: "Porter delivery booked" });
  }

  if (action === "delivered") {
    const paid = body.porterFarePaid === true;
    await admin.from("deliveries").update({ porter_fare_paid: paid, delivered_at: new Date().toISOString() }).eq("order_id", orderId);
    await admin.from("orders").update({ status: "delivered" }).eq("id", orderId);
    await admin.from("order_status_log").insert({ order_id: orderId, from_status: order.status, to_status: "delivered", changed_by: profile.id, note: paid ? "Delivered; Porter fare paid by customer" : "Delivered; Porter fare marked unpaid" });
  }

  return NextResponse.json({ message: "Order updated." });
}
