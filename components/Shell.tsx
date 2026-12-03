"use client";
import Link from "next/link"; import { usePathname, useRouter } from "next/navigation"; import { useEffect } from "react";
import { LayoutDashboard, Upload, Wallet, Store, ShieldCheck, LogOut, ListChecks, User as UserIcon, Briefcase, Trophy } from "lucide-react";
import { motion } from "framer-motion"; import { Skeleton } from "./ui";
import { useDB, me, logout, Role } from "@/lib/store";
const NAV: Record<Role, [string, string, any][]> = {
  citizen: [
    ["/dashboard", "Overview", LayoutDashboard],
    ["/green-hub", "Green Hub", Trophy],
    ["/upload", "Upload Waste", Upload],
    ["/contributions", "My Contributions", ListChecks],
    ["/wallet", "Green Wallet", Wallet],
    ["/marketplace", "Marketplace", Store],
    ["/profile", "Profile", UserIcon],
  ],
  admin: [["/admin", "Admin", ShieldCheck], ["/marketplace", "Marketplace", Store], ["/profile", "Profile", UserIcon]],
  business: [["/business", "Business", Briefcase], ["/marketplace", "Marketplace", Store], ["/profile", "Profile", UserIcon]],
};
export function Logo() { return <span className="flex items-center gap-2 font-bold text-[#253B2C]"><svg viewBox="0 0 32 32" width="32" height="32"><rect width="32" height="32" rx="9" fill="#3A8D5D" /><path d="M16 26V15" stroke="#fff" strokeWidth="2" strokeLinecap="round" /><path d="M16 17C16 11 11 8 6 9c0 6 4 9 10 8z" fill="#A8D5B5" /><path d="M16 14c0-5 4-8 10-7 0 6-4 9-10 7z" fill="#fff" /></svg>GoGreen</span>; }
export default function Shell({ children, role }: { children: React.ReactNode; role?: Role }) {
  const db = useDB(); const path = usePathname(); const r = useRouter(); const u = db && me(db);
  useEffect(() => { if (db && (!u || (role && u.role !== role))) r.replace("/login"); }, [db, u, role, r]);
  if (!db || !u) return <div className="space-y-4 p-10"><Skeleton className="h-10 w-64" /><Skeleton /><Skeleton className="h-48" /></div>;
  return (
    <div className="min-h-screen bg-[#F8FAF5] text-[#253B2C] md:flex">
      <aside className="flex gap-1 overflow-x-auto border-b bg-white p-3 md:w-60 md:flex-col md:border-b-0 md:border-r md:p-5">
        <div className="mb-4 hidden md:block"><Logo /></div>
        {NAV[u.role].map(([h, l, I]) => <Link key={h} href={h} className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm ${path === h ? "bg-[#A8D5B5] font-semibold" : "hover:bg-[#F8FAF5]"}`}><I size={16} />{l}</Link>)}
        <button onClick={async () => { await logout(); r.push("/login"); }} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-[#F8FAF5] md:mt-auto"><LogOut size={16} />Logout ({u.name})</button>
      </aside>
      <main className="flex-1 p-5 md:p-10">{children}</main>
    </div>);
}
export const Card = ({ children, className = "" }: any) => <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`rounded-2xl bg-white p-5 shadow-sm transition-shadow hover:shadow-md ${className}`}>{children}</motion.div>;
export const Stat = ({ label, value }: { label: string; value: any }) => <Card><div className="text-sm opacity-70">{label}</div><div className="text-3xl font-bold text-[#3A8D5D]">{value}</div></Card>;
