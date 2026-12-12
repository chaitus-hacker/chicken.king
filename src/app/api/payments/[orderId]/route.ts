import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest, { params }: { params: Promise<{ orderId: string }> }) {
  try {
    const bearer = request.headers.get("authorization")?.replace("Bearer ", "") || "";
    if (!bearer) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const { orderId } = await params;
    const admin = getAdminClient();
    const { data: identity, error: authError } = await admin.auth.getUser(bearer);
    if (authError || !identity.user) return NextResponse.json({ error: "Session expired." }, { status: 401 });

    const { data: order } = await admin.from("orders").select("id,user_id,total_payable_paise,payment_status,expires_at").eq("id", orderId).single();
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (order.user_id !== identity.user.id) return NextResponse.json({ error: "This order belongs to another customer." }, { status: 403 });
    if (new Date(order.expires_at).getTime() < Date.now()) return NextResponse.json({ error: "The 30-minute payment window has expired." }, { status: 400 });
    if (!["awaiting", "rejected"].includes(order.payment_status)) {
      return NextResponse.json({ error: "Payment proof can only be submitted for an awaiting or rejected payment." }, { status: 409 });
    }

    const form = await request.formData();
    const utr = String(form.get("utr") || "").replace(/\D/g, "");
    const file = form.get("screenshot");
    if (!/^\d{12}$/.test(utr)) return NextResponse.json({ error: "Enter the exact 12-digit UTR / transaction reference." }, { status: 400 });
    if (!(file instanceof File)) return NextResponse.json({ error: "A payment screenshot is required." }, { status: 400 });
    if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "The screenshot must be smaller than 5 MB." }, { status: 400 });

    const { data: duplicate } = await admin.from("payments").select("id,order_id").eq("utr", utr).neq("order_id", orderId).maybeSingle();
    if (duplicate) return NextResponse.json({ error: "This UTR has already been submitted for another order." }, { status: 400 });

    const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${identity.user.id}/${orderId}.${extension}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const { error: uploadError } = await admin.storage.from("payment-screenshots").upload(path, buffer, { contentType: file.type || "image/jpeg", upsert: true });
    if (uploadError) return NextResponse.json({ error: `Screenshot upload failed: ${uploadError.message}` }, { status: 400 });

    const { error } = await admin.from("payments").update({
      utr,
      screenshot_path: path,
      submitted_at: new Date().toISOString(),
      status: "submitted",
      reject_reason: null,
    }).eq("order_id", orderId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    await admin.from("orders").update({ status: "payment_submitted", payment_status: "submitted" }).eq("id", orderId);
    await admin.from("order_status_log").insert({ order_id: orderId, to_status: "payment_submitted", changed_by: identity.user.id, note: `UPI proof submitted: ${utr}` });

    return NextResponse.json({ message: "Payment proof submitted. Waiting for shop verification." });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not submit payment proof." }, { status: 500 });
  }
}
