"use client";

import Link from "next/link";
import { Home, Menu, Phone, ShoppingBag, Store, ClipboardList, UserRound } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/lib/cart";

const links = [
  ["Home", "/"],
  ["Shop", "/shop"],
  ["Today's Prices", "/shop"],
  ["How it works", "/#how-it-works"],
  ["Orders", "/account"],
  ["Contact", "/#contact"],
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { itemCount } = useCart();

  return (
    <>
    <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[var(--cream)]/90 backdrop-blur">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 py-3 sm:px-8">
        <Link href="/" className="leading-tight">
          <span className="block text-lg font-extrabold tracking-tight text-[var(--brand)]">BISMILLAH</span>
          <span className="block text-[9px] font-bold tracking-[.14em] text-[var(--muted)]">FRESH CHICKEN CENTER</span>
        </Link>
        <nav className="hidden items-center gap-5 xl:flex">
          {links.map(([name, href]) => <Link className="text-sm font-semibold text-[var(--muted)] hover:text-[var(--brand)]" href={href} key={name}>{name}</Link>)}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/auth/login" className="hidden rounded-xl px-3 py-2 text-sm font-bold hover:bg-white sm:block">Login</Link>
          <Link href="/cart" aria-label="Cart" className="relative rounded-xl bg-white p-2.5 text-[var(--brand)] shadow-sm">
            <ShoppingBag size={19} />
            {itemCount > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--brand)] px-1 text-[10px] font-black text-white">{itemCount}</span>}
          </Link>
          <button className="rounded-xl bg-white p-2.5 xl:hidden" onClick={() => setOpen(!open)} aria-label="Menu"><Menu size={19} /></button>
        </div>
      </div>
      {open && (
        <div className="border-t border-stone-200 bg-white px-5 py-4 xl:hidden">
          {links.map(([name, href]) => <Link className="block py-3 font-semibold" href={href} onClick={() => setOpen(false)} key={name}>{name}</Link>)}
          <a href="tel:+919912367575" className="mt-2 flex items-center gap-2 text-sm font-bold text-[var(--brand)]"><Phone size={16} /> 99123 67575</a>
        </div>
      )}
    </header>
    <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-[var(--line)] bg-white px-1 py-2 shadow-[0_-8px_24px_rgba(75,33,16,.08)] xl:hidden">
      {[["Home","/",Home],["Categories","/shop",Store],["Orders","/account",ClipboardList],["Cart","/cart",ShoppingBag],["Account","/auth/login",UserRound]].map(([name,href,Icon])=>{
        const NavIcon = Icon as typeof Home;
        return <Link className="flex flex-col items-center gap-1 text-[10px] font-bold text-[var(--muted)]" href={href as string} key={name as string}><NavIcon size={18}/>{name as string}</Link>;
      })}
    </nav>
    </>
  );
}
