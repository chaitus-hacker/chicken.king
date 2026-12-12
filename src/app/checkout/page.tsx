"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, MapPin } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { useCart } from "@/lib/cart";
import { supabase } from "@/lib/supabase/client";

export default function CheckoutPage() {
  const { items, itemTotalPaise, clear } = useCart();
  const router = useRouter();
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accepted) return setError("Please accept the Porter delivery charges policy.");
    if (!supabase) return setError("Supabase is not configured.");
    const session = (await supabase.auth.getSession()).data.session;
    if (!session) {
      router.push("/auth/login");
      return;
    }
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const address = {
      house: String(form.get("house")),
      area: String(form.get("area")),
      landmark: String(form.get("landmark") || ""),
      pincode: String(form.get("pincode")),
    };
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ items, address, acceptedPorterTerms: accepted, customerNote: form.get("note") }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not place the order.");
      clear();
      router.push(`/pay/${data.orderId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not place the order.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[var(--cream)]">
      <SiteHeader />
      <section className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
        <div className="mb-7 grid grid-cols-4 gap-2 text-center text-xs font-bold">
          {["Cart", "Address", "Review", "Pay"].map((step, index) => <div key={step} className={index < 2 ? "rounded-full bg-[var(--brand)] py-2 text-white" : "rounded-full bg-white py-2 text-[var(--muted)]"}>{step}</div>)}
        </div>
        {items.length === 0 ? (
          <div className="card p-8 text-center">Your cart is empty. <a className="font-bold text-[var(--brand)]" href="/shop">Add items</a>.</div>
        ) : (
          <form onSubmit={placeOrder} className="grid gap-5 lg:grid-cols-[1fr_340px]">
            <div className="card p-5 sm:p-7">
              <div className="flex items-center gap-2"><MapPin className="text-[var(--brand)]" size={20}/><h1 className="text-xl font-extrabold">Delivery address</h1></div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="sm:col-span-2"><span className="label">House / flat number</span><input className="input" name="house" required placeholder="Flat 401, Building name"/></label>
                <label><span className="label">Area</span><input className="input" name="area" required placeholder="Madinaguda"/></label>
                <label><span className="label">Pincode</span><input className="input" name="pincode" required inputMode="numeric" pattern="[0-9]{6}" placeholder="500049"/></label>
                <label className="sm:col-span-2"><span className="label">Landmark</span><input className="input" name="landmark" placeholder="Near HDFC Bank"/></label>
                <label className="sm:col-span-2"><span className="label">Cooking / packing note</span><textarea className="input min-h-24" name="note" placeholder="Less spicy, cut preference, call before arrival..."/></label>
              </div>
            </div>
            <aside className="card h-fit p-5">
              <h2 className="font-extrabold">Bill</h2>
              <div className="mt-4 flex justify-between text-sm"><span>Item total</span><strong>₹{itemTotalPaise / 100}</strong></div>
              <div className="mt-2 flex justify-between border-t border-[var(--line)] pt-3 text-lg"><strong>TOTAL TO PAY NOW BY UPI</strong><strong className="text-[var(--brand)]">₹{itemTotalPaise / 100}</strong></div>
              <div className="mt-4 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">
                Porter delivery charges are EXTRA. You will pay them directly to the Porter driver on delivery.
              </div>
              <label className="mt-4 flex items-start gap-2 text-sm leading-5">
                <input className="mt-1" type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
                I understand that Porter delivery charges are EXTRA and I will pay them directly to the delivery partner on delivery.
              </label>
              {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
              <button className="button-primary mt-5 w-full disabled:opacity-50" disabled={!accepted || busy}>
                {busy && <LoaderCircle className="animate-spin" size={18}/>} Proceed to pay
              </button>
            </aside>
          </form>
        )}
      </section>
    </main>
  );
}
