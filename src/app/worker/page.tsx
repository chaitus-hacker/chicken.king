"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Check, Truck, Volume2 } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

type WorkerOrder = {
  id: string;
  order_code: string;
  status: string;
  address_snapshot: { house: string; area: string; landmark: string; pincode: string };
  customer_note: string | null;
  order_items: Array<{ product_name: string; weight_grams: number; quantity: number }>;
  deliveries: Array<{ driver_name: string | null; porter_fare_paise: number | null }>;
};

export default function WorkerPage() {
  const [orders, setOrders] = useState<WorkerOrder[]>([]);
  const [message, setMessage] = useState("");
  const [fareOrder, setFareOrder] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const session = (await supabase.auth.getSession()).data.session;
    if (!session) return setMessage("कृपया वर्कर लॉगिन करें।");
    const response = await fetch("/api/worker/orders", { headers: { authorization: `Bearer ${session.access_token}` } });
    const data = await response.json();
    if (response.ok) setOrders(data.orders || []);
    else setMessage(data.error || "ऑर्डर लोड नहीं हुए।");
  }, []);

  useEffect(() => { load(); const interval = window.setInterval(load, 15000); return () => window.clearInterval(interval); }, [load]);

  async function action(orderId: string, action: string, extra: Record<string, unknown> = {}) {
    if (!supabase) return;
    const session = (await supabase.auth.getSession()).data.session;
    if (!session) return;
    const response = await fetch("/api/worker/orders", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ orderId, action, ...extra }),
    });
    const data = await response.json();
    setMessage(data.message || data.error || "");
    await load();
  }

  async function bookPorter(event: FormEvent<HTMLFormElement>, orderId: string) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await action(orderId, "book", {
      driverName: form.get("driverName"),
      driverPhone: form.get("driverPhone"),
      rideId: form.get("rideId"),
      porterFare: form.get("porterFare"),
    });
    setFareOrder(null);
  }

  return (
    <main className="min-h-screen bg-stone-950 px-4 py-6 text-white">
      <div className="mx-auto max-w-xl">
        <div className="flex items-center justify-between"><div><p className="text-sm font-bold text-red-300">वर्कर स्क्रीन</p><h1 className="mt-1 text-3xl font-black">आज के ऑर्डर</h1></div><button onClick={load} className="rounded-xl bg-white/10 p-3" aria-label="Refresh"><Volume2 size={22}/></button></div>
        <div className="mt-4 rounded-xl bg-amber-400 p-4 text-center text-lg font-black text-stone-950">पोर्टर का किराया ग्राहक देगा (डिलीवरी पर)</div>
        {message && <p className="mt-4 rounded-xl bg-white/10 p-3 text-sm">{message}</p>}
        <div className="mt-5 space-y-4">
          {orders.map((order) => {
            const delivery = order.deliveries?.[0];
            return (
              <article key={order.id} className="rounded-2xl border border-white/10 bg-white p-5 text-stone-950">
                <div className="flex items-start justify-between"><div><p className="text-sm font-black text-red-700">{order.order_code}</p><p className="mt-1 text-xs font-bold text-emerald-700">भुगतान कन्फर्म</p></div><p className="rounded-full bg-stone-100 px-3 py-1 text-xs font-black">{order.status}</p></div>
                <div className="mt-4 space-y-1 text-base font-bold">{order.order_items?.map((item, i)=><p key={i}>{item.quantity} × {item.product_name} — {item.weight_grams}g</p>)}</div>
                <div className="mt-4 rounded-xl bg-stone-100 p-3 text-sm"><b>पता:</b> {order.address_snapshot?.house}, {order.address_snapshot?.area}, {order.address_snapshot?.landmark}, {order.address_snapshot?.pincode}</div>
                {order.customer_note && <p className="mt-2 rounded-xl bg-amber-50 p-3 text-sm"><b>नोट:</b> {order.customer_note}</p>}
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {order.status === "paid" && <button className="rounded-xl bg-red-700 px-3 py-4 text-sm font-black text-white" onClick={()=>action(order.id,"prepare")}>तैयार करना शुरू</button>}
                  {order.status === "preparing" && <button className="rounded-xl bg-emerald-700 px-3 py-4 text-sm font-black text-white" onClick={()=>action(order.id,"ready")}><Check className="mr-1 inline" size={17}/>तैयार है</button>}
                  {(order.status === "ready" || order.status === "out_for_delivery") && <button className="rounded-xl bg-blue-700 px-3 py-4 text-sm font-black text-white" onClick={()=>setFareOrder(order.id)}><Truck className="mr-1 inline" size={17}/>डिलीवरी बुक करें</button>}
                  {order.status === "out_for_delivery" && <button className="rounded-xl bg-stone-950 px-3 py-4 text-sm font-black text-white" onClick={()=>action(order.id,"delivered",{porterFarePaid:window.confirm("क्या ग्राहक ने पोर्टर किराया दे दिया है?")})}>डिलीवर हो गया</button>}
                  <button className="rounded-xl border border-red-200 px-3 py-4 text-sm font-black text-red-700" onClick={()=>{const reason=window.prompt("रद्द करने का कारण"); if(reason) action(order.id,"cancel",{reason});}}>रद्द करें</button>
                </div>
                {fareOrder === order.id && <form className="mt-4 space-y-3 border-t pt-4" onSubmit={(event)=>bookPorter(event,order.id)}>
                  <input className="input" name="driverName" placeholder="ड्राइवर का नाम"/>
                  <input className="input" name="driverPhone" placeholder="ड्राइवर का फोन"/>
                  <input className="input" name="rideId" placeholder="Ride / booking ID"/>
                  <input className="input" name="porterFare" type="number" min="0" step="1" required placeholder="Porter किराया (₹)"/>
                  <button className="button-primary w-full">बुक हो गया</button>
                </form>}
                {delivery?.porter_fare_paise != null && <p className="mt-3 rounded-xl bg-amber-100 p-3 text-sm font-black">ग्राहक को ड्राइवर को ₹{delivery.porter_fare_paise/100} देना है</p>}
              </article>
            );
          })}
          {orders.length === 0 && <div className="rounded-2xl bg-white p-8 text-center text-stone-600">कोई भुगतान-कन्फर्म ऑर्डर नहीं है।</div>}
        </div>
      </div>
    </main>
  );
}
