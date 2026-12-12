"use client";

import { useEffect, useState } from "react";
import { Download, Search } from "lucide-react";
import * as XLSX from "xlsx";
import { supabase } from "@/lib/supabase/client";

type Customer = { id:string;full_name:string;mobile:string;email:string|null;created_at:string;last_login_at:string|null;is_active:boolean };

export default function CustomersPage() {
  const [customers,setCustomers]=useState<Customer[]>([]);
  const [search,setSearch]=useState("");
  useEffect(()=>{if(!supabase)return;supabase.from("profiles").select("id,full_name,mobile,email,created_at,last_login_at,is_active").eq("role","customer").order("created_at",{ascending:false}).then(({data})=>setCustomers(data||[]));},[]);
  const filtered=customers.filter((customer)=>`${customer.full_name} ${customer.mobile} ${customer.email||""}`.toLowerCase().includes(search.toLowerCase()));
  function exportCsv(){const sheet=XLSX.utils.json_to_sheet(filtered);const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,sheet,"Customers");XLSX.writeFile(book,"bismillah-customers.xlsx");}
  return <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="eyebrow">Owner</p><h1 className="mt-2 text-4xl font-extrabold">Customers</h1></div><button className="button-secondary" onClick={exportCsv}><Download size={17}/>Export Excel</button></div><label className="mt-7 flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-white px-4"><Search size={18}/><input className="w-full py-3 outline-none" value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search name, mobile or email"/></label><div className="card mt-5 overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead className="border-b border-[var(--line)] bg-stone-50"><tr><th className="px-5 py-3">Name</th><th className="px-5 py-3">Mobile</th><th className="px-5 py-3">Email</th><th className="px-5 py-3">Registered</th><th className="px-5 py-3">Status</th></tr></thead><tbody>{filtered.map((customer)=><tr className="border-b border-[var(--line)] last:border-0" key={customer.id}><td className="px-5 py-4 font-bold">{customer.full_name}</td><td className="px-5 py-4">{customer.mobile}</td><td className="px-5 py-4">{customer.email||"-"}</td><td className="px-5 py-4">{new Date(customer.created_at).toLocaleDateString("en-IN")}</td><td className="px-5 py-4"><span className={`rounded-full px-3 py-1 text-xs font-bold ${customer.is_active?"bg-emerald-50 text-emerald-700":"bg-red-50 text-red-700"}`}>{customer.is_active?"Active":"Blocked"}</span></td></tr>)}</tbody></table></div></main>;
}
