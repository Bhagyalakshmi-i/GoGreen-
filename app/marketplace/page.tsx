"use client";
import { useState } from "react"; import Shell, { Card } from "@/components/Shell"; import { Empty } from "@/components/ui"; import { useUI } from "@/components/ui"; import { useDB, me, balance, redeem } from "@/lib/store";
import { Store, AlertTriangle } from "lucide-react";
export default function Market() {
  const db = useDB(); const u = db && me(db); const { toast, confirm } = useUI(); const [q, setQ] = useState(""); const [cat, setCat] = useState("All"); const [code, setCode] = useState("");
  const bal = db && u ? balance(db, u.id) : 0; const mine = db && u ? db.redemptions.filter(r => r.userId === u.id) : [];
  const cats = db ? ["All", ...Array.from(new Set(db.businesses.map(b => b.category)))] : [];
  const items = db ? db.rewards.filter(r => { const b = db.businesses.find(x => x.id === r.businessId); return r.active && b && (cat === "All" || b.category === cat) && (b.name + r.title).toLowerCase().includes(q.toLowerCase()); }) : [];
  return (<Shell>{db && u && <div className="space-y-6"><h1 className="text-3xl font-bold">Rewards Marketplace <small className="text-sm font-normal opacity-60">· demo partners (fictional)</small></h1>
    {u.role === "citizen" && <p>Your balance: <b className="text-[#3A8D5D]">{bal}</b> Green Coins</p>}
    {code && <Card className="bg-[#A8D5B5]">🎉 Voucher generated: <b className="text-xl tracking-wider">{code}</b></Card>}
    <div className="flex flex-wrap gap-2"><input className="w-full max-w-sm rounded-xl border bg-white p-3" placeholder="Search offers or businesses" value={q} onChange={e => setQ(e.target.value)} />{cats.map(c => <button key={c} onClick={() => setCat(c)} className={`rounded-full px-4 py-2 text-sm ${cat === c ? "bg-[#3A8D5D] text-white" : "bg-white"}`}>{c}</button>)}</div>
    {items.length === 0 ? <Empty text="No offers match your search." /> : <div className="grid gap-4 md:grid-cols-3">{items.map(r => { const b = db.businesses.find(x => x.id === r.businessId)!;
      return <Card key={r.id}><div className="flex items-center gap-2 font-semibold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#A8D5B5]"><Store size={18} /></span>{b.name}</div><div className="text-xs opacity-60">{b.category} · {b.location} · Demo partner</div><div className="my-3 text-lg font-medium">{r.title}</div><div className="text-sm opacity-70">{r.description}</div><div className="mt-2 text-sm"><b>{r.coinCost}</b> coins · {r.availableQuantity} left</div>
        {u.role === "citizen" && (r.availableQuantity < 1 ? <p className="mt-2 text-sm text-red-600">Out of stock</p> : bal < r.coinCost ? <p className="mt-2 flex items-center gap-1 text-sm text-amber-700"><AlertTriangle size={14} />Need {r.coinCost - bal} more coins</p> :
          <button onClick={async () => { if (!(await confirm(`Redeem ${r.title} at ${b.name} for ${r.coinCost} coins?`))) return; const c = await redeem(u.id, r.id); if (c) { setCode(c); toast("Redeemed! Voucher " + c); } else toast("Redemption failed", "err"); }} className="mt-3 rounded-xl bg-[#3A8D5D] px-4 py-2 text-white transition hover:opacity-90">Redeem</button>)}</Card>; })}</div>}
    {u.role === "citizen" && <Card><h2 className="mb-2 font-semibold">Redemption history</h2>{mine.length === 0 ? <p className="text-sm opacity-60">No redemptions yet.</p> : mine.map(r => { const rw = db.rewards.find(x => x.id === r.rewardId); return <div key={r.id} className="flex justify-between border-t py-2 text-sm"><span><b>{r.voucherCode}</b> · {rw?.title} at {db.businesses.find(b => b.id === rw?.businessId)?.name}</span><span>{r.status} · {new Date(r.createdAt).toLocaleDateString()}</span></div>; })}</Card>}
  </div>}</Shell>);
}
