"use client";
import Shell, { Stat, Card } from "@/components/Shell"; import { useDB, me, balance } from "@/lib/store";
export default function Wallet() {
  const db = useDB(); const u = db && me(db); const tx = db && u ? db.txs.filter(t => t.userId === u.id) : [];
  const sum = (t: string) => tx.filter(x => x.type === t).reduce((a, x) => a + x.amount, 0);
  return (<Shell role="citizen">{db && u && <div className="space-y-6"><h1 className="text-3xl font-bold">Green Wallet</h1>
    <div className="grid gap-4 md:grid-cols-3"><Stat label="Available" value={balance(db, u.id)} /><Stat label="Earned" value={sum("earned")} /><Stat label="Redeemed" value={sum("redeemed")} /></div>
    <Card><h2 className="mb-3 font-semibold">Transactions</h2>{tx.length === 0 && <p className="opacity-60">No transactions yet.</p>}
      {tx.map(t => <div key={t.id} className="flex justify-between border-t py-2 text-sm"><span>{t.description}<br /><small className="opacity-60">{new Date(t.createdAt).toLocaleString()}</small></span><b className={t.type === "earned" ? "text-[#3A8D5D]" : "text-red-600"}>{t.type === "earned" ? "+" : "−"}{t.amount}</b></div>)}</Card></div>}</Shell>);
}
