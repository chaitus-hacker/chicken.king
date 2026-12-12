"use client";

import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { Check, Copy, ExternalLink, LoaderCircle, Upload } from "lucide-react";
import QRCode from "qrcode";
import { SiteHeader } from "@/components/site-header";
import { supabase } from "@/lib/supabase/client";

function PayPageContent() {
  const params = useParams();
  const orderId = String(params.orderId);
  const [order, setOrder] = useState<{ id: string; order_code: string; total_payable_paise: number; expires_at: string; payment_status: string } | null>(null);
  const [settings, setSettings] = useState<{ shop_upi_id: string | null; shop_upi_mobile: string | null; payee_name: string | null } | null>(null);
  const [qr, setQr] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function load() {
      if (!supabase) return;
      const [orderResult, settingsResult] = await Promise.all([
        supabase.from("orders").select("id,order_code,total_payable_paise,expires_at,payment_status").eq("id", orderId).single(),
        supabase.from("settings").select("shop_upi_id,shop_upi_mobile,payee_name").eq("id", true).single(),
      ]);
      setOrder(orderResult.data);
      setSettings(settingsResult.data);
    }

    load();
  }, [orderId]);

  useEffect(() => {
    if (!order) return;
    function tick() { setSeconds(Math.max(0, Math.floor((new Date(order!.expires_at).getTime() - Date.now()) / 1000))); }
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [order]);

  const upiLink = useMemo(() => {
    if (!order || !settings?.shop_upi_id) return "";
    const shop = settings.payee_name || "Bismillah Fresh Chicken Center";
    return `upi://pay?pa=${encodeURIComponent(settings.shop_upi_id)}&pn=${encodeURIComponent(shop)}&am=${(order.total_payable_paise / 100).toFixed(2)}&cu=INR&tn=${encodeURIComponent(order.order_code)}`;
  }, [order, settings]);

  useEffect(() => {
    if (upiLink) QRCode.toDataURL(upiLink, { width: 260, margin: 2 }).then(setQr).catch(() => setQr(""));
  }, [upiLink]);

  async function submitPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return setMessage("Supabase is not configured.");
    const session = (await supabase.auth.getSession()).data.session;
    if (!session) return setMessage("Please sign in again.");
    setBusy(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/payments/${orderId}`, {
        method: "POST",
        headers: { authorization: `Bearer ${session.access_token}` },
        body: form,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not submit payment.");
      setMessage(data.message);
      if (order) setOrder({ ...order, payment_status: "submitted" });
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not submit payment.");
    } finally {
      setBusy(false);
    }
  }

  const copy = async (value: string) => navigator.clipboard?.writeText(value);
  const minutes = Math.floor(seconds / 60);
  const remaining = `${minutes}:${String(seconds % 60).padStart(2, "0")}`;

  if (!order) return <main className="min-h-screen bg-[var(--cream)]"><SiteHeader/><div className="mx-auto max-w-xl p-10 text-center">Loading payment details…</div></main>;

  if (order.payment_status === "submitted" || order.payment_status === "confirmed") {
    return (
      <main className="min-h-screen bg-[var(--cream)]"><SiteHeader/><section className="mx-auto max-w-xl px-5 py-14 text-center">
        <div className="card p-8"><div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-emerald-100 text-emerald-700">{order.payment_status === "confirmed" ? <Check size={42}/> : <LoaderCircle className="animate-spin" size={42}/>}</div>
        <h1 className="mt-6 text-3xl font-extrabold">{order.payment_status === "confirmed" ? "Payment confirmed" : "Payment proof submitted"}</h1>
        <p className="mt-3 text-[var(--muted)]">{order.payment_status === "confirmed" ? "The shop has verified it. Your order is now in preparation." : "Waiting for the shop to verify your UPI payment."}</p>
        <p className="mt-5 font-bold">Order {order.order_code}</p></div>
      </section></main>
    );
  }

  if (seconds === 0) return <main className="min-h-screen bg-[var(--cream)]"><SiteHeader/><section className="mx-auto max-w-xl px-5 py-14"><div className="card p-8 text-center"><h1 className="text-2xl font-extrabold">Payment window expired</h1><p className="mt-3 text-[var(--muted)]">Please start a new order. Previous payment details cannot be submitted.</p><a href="/shop" className="button-primary mt-6">Shop again</a></div></section></main>;

  return (
    <main className="min-h-screen bg-[var(--cream)]"><SiteHeader />
      <section className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
        <div className="mb-6 grid grid-cols-4 gap-2 text-center text-xs font-bold">{["Cart","Address","Review","Pay"].map((step,i)=><div key={step} className={i<3?"rounded-full bg-[var(--brand)] py-2 text-white":"rounded-full bg-[var(--brand)] py-2 text-white"}>{step}</div>)}</div>
        <div className="grid gap-5 lg:grid-cols-[1fr_400px]">
          <div className="card p-6 text-center">
            <p className="eyebrow">Pay now · {order.order_code}</p>
            <h1 className="mt-3 text-4xl font-extrabold">₹{order.total_payable_paise / 100}</h1>
            <p className="mt-2 text-sm font-bold text-red-700">Payment window: {remaining}</p>
            {qr && <img className="mx-auto mt-5 h-64 w-64 rounded-2xl border border-[var(--line)] p-2" src={qr} alt={`UPI QR for ${order.order_code}`}/>}
            {upiLink && <a className="button-primary mt-5 w-full" href={upiLink}>Pay with UPI app <ExternalLink size={17}/></a>}
            <div className="mt-4 flex items-center justify-between rounded-xl bg-stone-50 p-3 text-sm"><span><b>UPI ID:</b> {settings?.shop_upi_id || "Shop UPI pending"}</span><button aria-label="Copy UPI ID" onClick={()=>settings?.shop_upi_id && copy(settings.shop_upi_id)}><Copy size={16}/></button></div>
            <div className="mt-2 flex items-center justify-between rounded-xl bg-stone-50 p-3 text-sm"><span><b>Shop mobile:</b> {settings?.shop_upi_mobile || "Not set"}</span><button aria-label="Copy shop mobile" onClick={()=>settings?.shop_upi_mobile && copy(settings.shop_upi_mobile)}><Copy size={16}/></button></div>
            <p className="mt-5 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-900">Porter delivery charge is EXTRA and is paid directly to the Porter driver after delivery.</p>
          </div>
          <form onSubmit={submitPayment} className="card h-fit p-6">
            <h2 className="text-xl font-extrabold">Submit payment proof</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">Please pay the exact amount. Orders are confirmed after the shop verifies your payment (usually within a few minutes).</p>
            <label className="mt-5 block"><span className="label">12-digit UTR / transaction reference</span><input className="input" name="utr" inputMode="numeric" minLength={12} maxLength={12} pattern="[0-9]{12}" required placeholder="Enter 12 digits"/></label>
            <label className="mt-4 block"><span className="label">Payment screenshot</span><div className="flex items-center gap-3 rounded-xl border border-[var(--line)] p-3"><Upload size={18}/><input name="screenshot" type="file" accept="image/jpeg,image/png,image/webp" required/></div></label>
            {message && <p role="alert" className={`mt-4 rounded-xl p-3 text-sm ${message.includes("submitted") ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>{message}</p>}
            <button className="button-primary mt-5 w-full" disabled={busy}>{busy && <LoaderCircle className="animate-spin" size={18}/>} Submit proof</button>
          </form>
        </div>
      </section>
    </main>
  );
}

export default function PayPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[var(--cream)]"><SiteHeader/><div className="p-10 text-center">Loading payment…</div></main>}>
      <PayPageContent />
    </Suspense>
  );
}
