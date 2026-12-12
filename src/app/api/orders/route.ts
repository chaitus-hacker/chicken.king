import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";

function orderCode(sequence: number) {
  return `CH-${String(sequence).padStart(4, "0")}`;
}

export async function POST(request: NextRequest) {
  let bearer: string | null = null;
  try {
    bearer = request.headers.get("authorization")?.replace("Bearer ", "") || null;
    if (!bearer) return NextResponse.json({ error: "Please sign in before checkout." }, { status: 401 });

    const admin = getAdminClient();
    const { data: identity, error: authError } = await admin.auth.getUser(bearer);
    if (authError || !identity.user) return NextResponse.json({ error: "Your session expired." }, { status: 401 });

    const body = await request.json();
    if (!body.acceptedPorterTerms || !body.address) {
      return NextResponse.json({ error: "Accept the Porter terms and enter a delivery address." }, { status: 400 });
    }
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json({ error: "Your cart is empty." }, { status: 400 });
    }

    const today = new Date().toISOString().slice(0, 10);
    let itemTotal = 0;
    const lockedItems: Array<{ product_id: string; product_name: string; weight_grams: number; quantity: number; cut_preference: string; unit_price_paise: number; notes: string | null }> = [];

    for (const item of body.items) {
      const { data: product } = await admin.from("products").select("id,name,default_weight_grams").eq("id", item.productId).eq("is_active", true).single();
      const { data: daily } = await admin.from("daily_prices").select("price_paise,in_stock").eq("product_id", item.productId).eq("price_date", today).single();
      if (!product || !daily?.in_stock) return NextResponse.json({ error: `One item is unavailable: ${product?.name || "Unknown item"}.` }, { status: 400 });
      const weight = Number(item.weight);
      const quantity = Number(item.quantity);
      if (!Number.isInteger(weight) || weight <= 0 || !Number.isInteger(quantity) || quantity <= 0) {
        return NextResponse.json({ error: "Invalid cart quantity or weight." }, { status: 400 });
      }
      const unitPrice = Math.round(daily.price_paise * weight / product.default_weight_grams);
      itemTotal += unitPrice * quantity;
      lockedItems.push({
        product_id: product.id,
        product_name: product.name,
        weight_grams: weight,
        quantity,
        cut_preference: String(item.cutPreference || "Standard cut"),
        unit_price_paise: unitPrice,
        notes: item.notes ? String(item.notes).slice(0, 500) : null,
      });
    }

    const { data: settings } = await admin.from("settings").select("packing_fee_paise").eq("id", true).maybeSingle();
    const packingFee = settings?.packing_fee_paise || 0;
    const total = itemTotal + packingFee;

    const countResult = await admin.from("orders").select("id", { count: "exact", head: true });
    const sequence = (countResult.count || 0) + 1042;
    const code = orderCode(sequence);
    const expires = new Date(Date.now() + 30 * 60 * 1000).toISOString();

    const { data: order, error: orderError } = await admin.from("orders").insert({
      order_code: code,
      user_id: identity.user.id,
      status: "awaiting_payment",
      payment_status: "awaiting",
      item_total_paise: itemTotal,
      packing_fee_paise: packingFee,
      total_payable_paise: total,
      address_snapshot: body.address,
      accepted_porter_terms: true,
      accepted_porter_terms_at: new Date().toISOString(),
      expires_at: expires,
      customer_note: body.customerNote ? String(body.customerNote).slice(0, 500) : null,
    }).select("id,order_code").single();

    if (orderError || !order) return NextResponse.json({ error: orderError?.message || "Could not create order." }, { status: 400 });

    const { error: itemsError } = await admin.from("order_items").insert(
      lockedItems.map((item) => ({ order_id: order.id, ...item }))
    );
    if (itemsError) {
      await admin.from("orders").delete().eq("id", order.id);
      return NextResponse.json({ error: "Could not save the order items." }, { status: 400 });
    }

    await admin.from("payments").insert({ order_id: order.id, amount_paise: total, status: "awaiting" });
    await admin.from("order_status_log").insert({ order_id: order.id, to_status: "awaiting_payment", changed_by: identity.user.id, note: "Order created" });

    return NextResponse.json({ orderId: order.id, orderCode: order.order_code });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not create order." }, { status: 500 });
  }
}
