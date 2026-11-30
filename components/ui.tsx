"use client";
import { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { CupSoda, FileText, Cog, Wine, Apple, Cpu, Trash2, X } from "lucide-react";
export const CAT_ICON: Record<string, any> = { Plastic: CupSoda, Paper: FileText, Metal: Cog, Glass: Wine, Organic: Apple, "E-waste": Cpu, General: Trash2 };
type Ctx = { toast: (m: string, k?: "ok" | "err") => void; confirm: (m: string) => Promise<boolean> };
const C = createContext<Ctx>({ toast: () => {}, confirm: async () => true });
export const useUI = () => useContext(C);
export function Providers({ children }: { children: ReactNode }) {
  const [ts, setTs] = useState<{ id: number; msg: string; kind: string }[]>([]); const [cf, setCf] = useState<{ m: string; res: (b: boolean) => void } | null>(null);
  const toast = useCallback((msg: string, kind: "ok" | "err" = "ok") => { const id = Math.random(); setTs(t => [...t, { id, msg, kind }]); setTimeout(() => setTs(t => t.filter(x => x.id !== id)), 3500); }, []);
  const confirm = useCallback((m: string) => new Promise<boolean>(res => setCf({ m, res })), []);
  const close = (b: boolean) => { cf?.res(b); setCf(null); };
  return (<C.Provider value={{ toast, confirm }}>{children}
    <div className="fixed right-4 top-4 z-[60] space-y-2">{ts.map(t => <div key={t.id} className={`rounded-xl px-4 py-3 text-sm text-white shadow-lg ${t.kind === "ok" ? "bg-[#3A8D5D]" : "bg-red-600"}`}>{t.msg}</div>)}</div>
    {cf && <div className="fixed inset-0 z-[60] grid place-items-center bg-black/40 p-4"><div className="w-full max-w-sm rounded-2xl bg-white p-6 text-[#253B2C]"><p className="mb-5">{cf.m}</p><div className="flex justify-end gap-2"><button onClick={() => close(false)} className="rounded-xl px-4 py-2 hover:bg-[#F8FAF5]">Cancel</button><button onClick={() => close(true)} className="rounded-xl bg-[#3A8D5D] px-4 py-2 text-white">Confirm</button></div></div></div>}
  </C.Provider>);
}
export const Skeleton = ({ className = "h-24" }: { className?: string }) => <div className={`animate-pulse rounded-2xl bg-[#A8D5B5]/40 ${className}`} />;
export const Empty = ({ text }: { text: string }) => <div className="grid place-items-center gap-2 rounded-2xl border-2 border-dashed border-[#A8D5B5] p-8 text-center text-sm opacity-70"><Trash2 size={28} className="text-[#3A8D5D]" />{text}</div>;
export function Modal({ children, onClose }: { children: ReactNode; onClose: () => void }) { return <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={onClose}><div className="relative max-h-[90vh] overflow-auto rounded-2xl bg-white p-4" onClick={e => e.stopPropagation()}><button className="absolute right-3 top-3" onClick={onClose}><X size={18} /></button>{children}</div></div>; }
export const Badge = ({ s }: { s: string }) => <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${s === "Approved" || s === "Used" ? "bg-green-100 text-green-800" : s === "Rejected" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}>{s}</span>;
