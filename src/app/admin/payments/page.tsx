"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, RefreshCw, X } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

type Payment = {
  id: string;
  order_id: string;
  amount_paise: number;
  utr: string;
  screenshot_url: string;
  status: string;
  reject_reason: string | null;
  submitted_at: string;
  orders: { order_code: string; profiles: { full_name: string; mobile: string } };
};

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    if (!supabase) return;
    const session = (await supabase.auth.getSession()).data.session;
    if (!session) return setMessage("Please sign in as the owner.");
    const response = await fetch("/api/admin/payments", { headers: { authorization: `Bearer ${session.access_token}` } });
    const data = await response.json();
    if (response.ok) setPayments(data.payments || []);
    else setMessage(data.error || "Could not load payments.");
  }, []);

  useEffect(() => { load(); }, [load]);

  async function action(paymentId: string, action: "confirm" | "reject") {
    if (!supabase) return;
    let reason = "";
    if (action === "reject") reason = window.prompt("Reject reason (amount mismatch, not received, etc.)") || "";
    const session = (await supabase.auth.getSession()).data.session;
    if (!session) return;
    const response = await fetch("/api/admin/payments", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ paymentId, action, reason }),
    });
    const data = await response.json();
    setMessage(data.message || data.error || "");
    await load();
  }

  const queued = payments.filter((payment) => payment.status === "submitted");

  return (
    <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <div className="flex items-start justify-between">
        <div><p className="eyebrow">Owner verification queue</p><h1 className="mt-2 text-4xl font-extrabold">Payments to verify</h1></div>
        <button className="button-secondary" onClick={load}><RefreshCw size={17}/> Refresh</button>
      </div>
      {message && <p className="mt-5 rounded-xl bg-stone-100 p-3 text-sm">{message}</p>}
      {queued.length === 0 && <div className="card mt-8 p-8 text-center text-[var(--muted)]">No payment proofs are waiting.</div>}
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        {queued.map((payment) => (
          <article className="card p-5" key={payment.id}>
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-sm font-bold text-[var(--brand)]">{payment.orders?.order_code}</p><h2 className="mt-1 font-extrabold">{payment.orders?.profiles?.full_name}</h2><p className="text-sm text-[var(--muted)]">{payment.orders?.profiles?.mobile}</p></div>
              <div className="text-right"><p className="text-xl font-extrabold">₹{payment.amount_paise / 100}</p><p className="mt-1 text-xs text-[var(--muted)]">{payment.utr}</p></div>
            </div>
            {payment.screenshot_url && <a href={payment.screenshot_url} target="_blank" rel="noreferrer"><img className="mt-4 h-64 w-full rounded-xl object-contain bg-stone-100" src={payment.screenshot_url} alt="Payment screenshot"/></a>}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button className="rounded-xl bg-emerald-600 px-4 py-3 font-bold text-white" onClick={() => action(payment.id, "confirm")}><Check className="mr-2 inline" size={18}/>Confirm payment</button>
              <button className="rounded-xl bg-red-700 px-4 py-3 font-bold text-white" onClick={() => action(payment.id, "reject")}><X className="mr-2 inline" size={18}/>Reject</button>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
