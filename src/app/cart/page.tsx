"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { useCart } from "@/lib/cart";

export default function CartPage() {
  const { items, setQuantity, removeItem, itemTotalPaise } = useCart();

  return (
    <main className="min-h-screen bg-[var(--cream)]">
      <SiteHeader />
      <section className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
        <p className="eyebrow">Your basket</p>
        <h1 className="mt-2 text-4xl font-extrabold">Cart</h1>
        {items.length === 0 ? (
          <div className="card mt-8 p-10 text-center">
            <ShoppingBag className="mx-auto text-[var(--brand)]" size={42} />
            <h2 className="mt-4 text-xl font-extrabold">Your cart is empty</h2>
            <Link href="/shop" className="button-primary mt-6">Shop fresh chicken</Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_300px]">
            <div className="space-y-3">
              {items.map((item) => (
                <article key={`${item.productId}-${item.weight}`} className="card flex items-center gap-4 p-4">
                  <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-red-50 text-2xl">🍗</div>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-extrabold">{item.name}</h2>
                    <p className="text-sm text-[var(--muted)]">{item.weight >= 1000 ? "1 kg" : `${item.weight} g`} · ₹{item.pricePaise / 100}</p>
                    <div className="mt-3 inline-flex items-center rounded-xl border border-[var(--line)] bg-white">
                      <button className="p-2" onClick={() => setQuantity(item.productId, item.weight, item.quantity - 1)} aria-label="Decrease"><Minus size={15} /></button>
                      <span className="min-w-8 text-center text-sm font-bold">{item.quantity}</span>
                      <button className="p-2" onClick={() => setQuantity(item.productId, item.weight, item.quantity + 1)} aria-label="Increase"><Plus size={15} /></button>
                    </div>
                  </div>
                  <button className="p-2 text-[var(--muted)] hover:text-red-700" onClick={() => removeItem(item.productId, item.weight)} aria-label="Remove"><Trash2 size={18} /></button>
                </article>
              ))}
            </div>
            <aside className="card h-fit p-5">
              <h2 className="font-extrabold">Order summary</h2>
              <div className="mt-4 flex justify-between text-sm"><span>Item total</span><strong>₹{itemTotalPaise / 100}</strong></div>
              <div className="mt-3 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-900">Delivery: Extra. Pay the Porter driver directly at your doorstep.</div>
              <Link href="/checkout" className="button-primary mt-5 w-full">Proceed to checkout</Link>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}
