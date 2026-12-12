"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Clock3, PackageCheck, Truck } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { supabase } from "@/lib/supabase/client";

type Order = {
  id: string;
  order_code: string;
  status: string;
  payment_status: string;
  total_payable_paise: number;
  refund_status: string;
  created_at: string;
  deliveries: Array<{ porter_fare_paise: number | null; driver_name: string | null; driver_phone: string | null }>;
};

export default function AccountPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!supabase) return setLoading(false);
      const session = (await supabase.auth.getSession()).data.session;
      if (!session) { setLoading(false); return; }
      const { data } = await supabase.from("orders").select("id,order_code,status,payment_status,total_payable_paise,refund_status,created_at,deliveries(porter_fare_paise,driver_name,driver_phone)").order("created_at", { ascending: false });
      setOrders(data || []);
      setLoading(false);
    }
    load();
  }, []);

  const steps = ["awaiting_payment","payment_submitted","paid","preparing","out_for_delivery","delivered"];

  return (
    <main className="min-h-screen bg-[var(--cream)]"><SiteHeader/>
      <section className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
        <p className="eyebrow">My account</p><h1 className="mt-2 text-4xl font-extrabold">Your orders</h1>
        {loading ? <div className="mt-8 h-40 animate-pulse rounded-3xl bg-stone-200"/> : orders.length === 0 ? <div className="card mt-8 p-10 text-center"><PackageCheck className="mx-auto text-[var(--brand)]" size={42}/><h2 className="mt-4 text-xl font-extrabold">No orders yet</h2><Link className="button-primary mt-6" href="/shop">Shop fresh chicken</Link></div> :
          <div className="mt-8 space-y-5">{orders.map((order)=>{
            const active = Math.max(0, steps.indexOf(order.status));
            const delivery = order.deliveries?.[0];
            return <article className="card p-5" key={order.id}>
              <div className="flex flex-wrap justify-between gap-3"><div><p className="text-sm font-bold text-[var(--brand)]">{order.order_code}</p><p className="mt-1 text-xs text-[var(--muted)]">{new Date(order.created_at).toLocaleString("en-IN")}</p></div><div className="text-right"><p className="font-extrabold">₹{order.total_payable_paise/100} paid by UPI</p><p className="mt-1 text-xs font-bold">{order.payment_status}</p></div></div>
              <div className="mt-5 flex items-center justify-between">
                {["Awaiting","Proof","Confirmed","Preparing","Out","Delivered"].map((label,i)=><div className="flex flex-1 flex-col items-center text-center" key={label}><div className={`grid h-7 w-7 place-items-center rounded-full ${i<=active?"bg-[var(--brand)] text-white":"bg-stone-200 text-stone-400"}`}>{i<active?<Check size={15}/>:i===4?<Truck size={14}/>:<Clock3 size={14}/>}</div><span className="mt-2 hidden text-[10px] font-bold sm:block">{label}</span></div>)}
              </div>
              {delivery?.porter_fare_paise != null && <div className="mt-5 rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-900">Please pay ₹{delivery.porter_fare_paise/100} to the Porter driver on delivery{delivery.driver_name ? ` · ${delivery.driver_name} ${delivery.driver_phone || ""}` : ""}.</div>}
              {order.refund_status !== "none" && <p className="mt-4 rounded-xl bg-blue-50 p-3 text-sm font-bold text-blue-800">Refund: {order.refund_status}</p>}
              <div className="mt-5 flex flex-wrap gap-2"><Link className="button-secondary" href={`/pay/${order.id}`}>View payment / receipt</Link><button className="button-secondary" onClick={()=>window.print()}>Print receipt</button></div>
            </article>;
          })}</div>}
      </section>
    </main>
  );
}
