import Link from "next/link";
import { ArrowRight, Clock3, MapPin, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { SiteHeader } from "@/components/site-header";

const trustItems = [[ShieldCheck, "Hygienically handled"], [Clock3, "Freshly cut to order"], [Truck, "Porter delivery available"]];
export default function Home() {
  return (
    <main className="min-h-screen bg-[var(--cream)] text-[var(--ink)]">
      <SiteHeader />
      <section className="mx-auto grid max-w-7xl gap-10 px-5 pb-16 pt-12 sm:px-8 lg:grid-cols-[1.1fr_.9fr] lg:items-center lg:gap-20 lg:py-24">
        <div>
          <p className="eyebrow"><Sparkles size={15} /> Madinaguda&apos;s trusted chicken shop</p>
          <h1 className="mt-5 max-w-3xl text-5xl font-extrabold leading-[1.05] tracking-[-.045em] sm:text-6xl">Fresh chicken, <span className="text-[var(--brand)]">cut your way.</span></h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-[var(--muted)]">Quality chicken from Bismillah Fresh Chicken Center—prepared with care and delivered around Madinaguda.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row"><Link href="/shop" className="button-primary">Order fresh chicken <ArrowRight size={18} /></Link><a href="tel:+919912367575" className="button-secondary">Call the shop</a></div>
          <p className="mt-5 flex items-center gap-2 text-sm font-medium text-[var(--muted)]"><MapPin size={16} className="text-[var(--brand)]" /> Opposite HDFC Bank, Manjeera Pipeline Road</p>
        </div>
        <div className="relative overflow-hidden rounded-[2rem] bg-[var(--brand-dark)] p-7 text-white shadow-2xl shadow-red-950/20 sm:p-10">
          <div className="absolute -right-16 -top-14 h-52 w-52 rounded-full bg-[var(--gold)]/20" />
          <p className="relative text-sm font-semibold uppercase tracking-[.18em] text-red-100">Today&apos;s promise</p>
          <h2 className="relative mt-4 text-3xl font-bold leading-tight">Clean cuts. Honest prices. Simple UPI payment.</h2>
          <div className="relative mt-9 rounded-2xl bg-white/10 p-5 backdrop-blur"><p className="text-sm text-red-100">Delivery note</p><p className="mt-1 font-semibold">Chicken is prepaid by UPI. Porter fare is extra and paid directly to the driver on delivery.</p></div>
        </div>
      </section>
      <section className="border-y border-stone-200 bg-white"><div className="mx-auto grid max-w-7xl divide-y divide-stone-200 px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-8">{trustItems.map(([Icon,text])=><div className="flex items-center gap-3 py-5 text-sm font-semibold" key={text as string}><Icon size={21} className="text-[var(--brand)]"/>{text as string}</div>)}</div></section>
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <p className="eyebrow">Popular today</p><h2 className="mt-2 text-3xl font-extrabold">Fresh cuts for every meal</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{["Chicken Curry Cut","Boneless Breast","Chicken Wings","Country Chicken"].map((name,i)=><article className="card p-5 transition hover:-translate-y-1" key={name}><div className="grid h-36 place-items-center rounded-2xl bg-gradient-to-br from-red-100 to-amber-50 text-5xl">{["🍗","🥩","🍖","🐔"][i]}</div><h3 className="mt-4 font-extrabold">{name}</h3><p className="mt-1 text-sm text-[var(--muted)]">Freshly cut • 250g / 500g / 1kg</p><Link className="button-primary mt-4 w-full" href="/shop">Choose cut</Link></article>)}</div>
      </section>
      <section id="how-it-works" className="bg-white py-16"><div className="mx-auto max-w-7xl px-5 sm:px-8"><p className="eyebrow">How it works</p><h2 className="mt-2 text-3xl font-extrabold">Four simple steps</h2><div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{["Choose your cut","Pay exact amount by UPI","We verify and prepare","Porter delivers; pay driver extra"].map((step,i)=><div className="card p-5" key={step}><span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--brand)] font-black text-white">{i+1}</span><p className="mt-4 font-extrabold">{step}</p></div>)}</div></div></section>
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8"><div className="grid gap-8 lg:grid-cols-2"><div><p className="eyebrow">Questions</p><h2 className="mt-2 text-3xl font-extrabold">Frequently asked</h2><div className="mt-5 space-y-3">{[
        ["Is chicken paid before delivery?","Yes. Pay the exact chicken amount by UPI and submit the 12-digit UTR and screenshot for verification."],
        ["Are Porter charges included?","No. Porter delivery charges are extra and are paid directly to the Porter driver after delivery."],
        ["How do you verify payment?","The shop compares the UTR and screenshot with the UPI app/bank SMS before confirming the order."]
      ].map(([q,a])=><details className="card p-5" key={q}><summary className="cursor-pointer font-extrabold">{q}</summary><p className="mt-3 text-sm leading-6 text-[var(--muted)]">{a}</p></details>)}</div></div><div id="contact" className="card overflow-hidden p-7"><p className="eyebrow">Visit or call</p><h2 className="mt-3 text-2xl font-extrabold">Bismillah Fresh Chicken Center</h2><p className="mt-4 text-[var(--muted)]">Opposite HDFC Bank, Manjeera Pipeline Road, Madinaguda, Hyderabad</p><p className="mt-3 font-bold">99123 67575</p><div className="mt-6 flex flex-col gap-3 sm:flex-row"><a className="button-primary" href="tel:+919912367575">Call shop</a><a className="button-secondary" target="_blank" href="https://wa.me/919912367575">WhatsApp</a></div></div></div></section>
      <footer className="border-t border-[var(--line)] bg-white py-8 text-center text-sm text-[var(--muted)]">Fresh chicken • Madinaguda, Hyderabad • Open daily</footer>
    </main>
  );
}
