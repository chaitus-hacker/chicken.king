"use client";
import { useEffect } from "react"; import { supabase } from "@/lib/supabase/client";
export default function CallbackPage() { useEffect(() => { supabase?.auth.getSession().then(() => window.location.replace("/account")); }, []); return <main className="grid min-h-screen place-items-center">Signing you in…</main>; }
