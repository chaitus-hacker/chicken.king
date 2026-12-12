import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-[var(--cream)] px-5 text-center">
      <div className="card max-w-md p-10"><p className="text-5xl">🍗</p><h1 className="mt-4 text-3xl font-extrabold">Page not found</h1><p className="mt-3 text-[var(--muted)]">This cut is not on the menu.</p><Link className="button-primary mt-6" href="/">Back home</Link></div>
    </main>
  );
}
