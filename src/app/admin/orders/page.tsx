"use client";

import { useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import * as XLSX from "xlsx";
import { supabase } from "@/lib/supabase/client";

type Order = {
  id: string; order_code: string; status: string; payment_status: string; total_payable_paise: number;
  refund_status: string; created_at: string; profiles: Array<{ full_name: string; mobile: string }>;
  deliveries: Array<{ porter_fare_paise: number | null; porter_fare_paid: boolean | null }>;
};

export default function AdminOrdersPage() {
  const [orders,setOrders]=useState<Order[]>([]);
  const [message,setMessage]=useState("");

  async function load() {
    if (!supabase) return;
    const { data,error } = await supabase.from("orders").select("id,order_code,status,payment_status,total_payable_paise,refund_status,created_at,profiles(full_name,mobile),deliveries(porter_fare_paise,porter_fare_paid)").order("created_at",{ascending:false});
    if (error) setMessage(error.message); else setOrders(data || []);
  }
  useEffect(()=>{ const timer=window.setTimeout(()=>{void load();},0); return ()=>window.clearTimeout(timer); },[]);

  async function refund(orderId:string) {
    if (!supabase) return;
    const utr=window.prompt("Refund UTR (optional)") || "";
    const note=window.prompt("Refund note") || "";
    const session=(await supabase.auth.getSession()).data.session;
    if (!session) return;
    const response=await fetch("/api/admin/refunds",{method:"POST",headers:{authorization:`Bearer ${session.access_token}`,"content-type":"application/json"},body:JSON.stringify({orderId,refundUtr:utr,note})});
    const data=await response.json();
    setMessage(data.message || data.error || "");
    await load();
  }

  function exportReport() {
    const rows=orders.map((order)=>({Order:order.order_code,Date:order.created_at,Customer:order.profiles?.[0]?.full_name,Mobile:order.profiles?.[0]?.mobile,UPIAmount:order.total_payable_paise/100,PaymentStatus:order.payment_status,Status:order.status,PorterFare:order.deliveries?.[0]?.porter_fare_paise ? order.deliveries[0].porter_fare_paise!/100 : 0,RefundStatus:order.refund_status}));
    const sheet=XLSX.utils.json_to_sheet(rows);
    const workbook=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook,sheet,"Payments");
    XLSX.writeFile(workbook,"bismillah-payments-report.xlsx");
  }

  return <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="eyebrow">Owner orders</p><h1 className="mt-2 text-4xl font-extrabold">Order tracking</h1></div><div className="flex gap-2"><button className="button-secondary" onClick={load}><RefreshCw size={17}/>Refresh</button><button className="button-primary" onClick={exportReport}><Download size={17}/>Excel report</button></div></div>
    {message&&<p className="mt-5 rounded-xl bg-stone-100 p-3 text-sm">{message}</p>}
    <div className="mt-6 grid gap-4">{orders.map((order)=><article className="card p-5" key={order.id}><div className="flex flex-wrap justify-between gap-3"><div><p className="font-black text-[var(--brand)]">{order.order_code}</p><p className="mt-1 font-bold">{order.profiles?.[0]?.full_name} · {order.profiles?.[0]?.mobile}</p></div><div className="text-right"><p className="font-extrabold">₹{order.total_payable_paise/100}</p><p className="text-xs text-[var(--muted)]">{order.payment_status}</p></div></div><div className="mt-4 flex flex-wrap gap-2 text-xs font-bold"><span className="rounded-full bg-stone-100 px-3 py-2">{order.status}</span><span className="rounded-full bg-amber-50 px-3 py-2">Porter: {order.deliveries?.[0]?.porter_fare_paise ? `₹${order.deliveries[0].porter_fare_paise!/100}` : "Not set"}</span>{order.deliveries?.[0]?.porter_fare_paid===false&&<span className="rounded-full bg-red-100 px-3 py-2 text-red-800">Porter fare unpaid</span>}</div>{order.status==="paid"||order.status==="preparing"||order.status==="ready"||order.status==="out_for_delivery" ? <button className="button-secondary mt-4" onClick={()=>refund(order.id)}>Record refund</button>:null}</article>)}</div>
  </main>;
}
