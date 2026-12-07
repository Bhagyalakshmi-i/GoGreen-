"use client";
import { useState } from "react"; import Shell, { Stat, Card } from "@/components/Shell"; import { Badge, Empty, Modal, useUI } from "@/components/ui"; import { useDB, review, manage, Role } from "@/lib/store";
const TABS = ["Submissions", "Users", "Businesses", "Offers", "Transactions"];
export default function Admin() {
  const db = useDB(); const { toast, confirm } = useUI(); const [tab, setTab] = useState("Submissions"); const [pv, setPv] = useState(""); const [bf, setBf] = useState({ name: "", category: "", location: "", ownerEmail: "" });
  if (!db) return <Shell role="admin">{null}</Shell>;
  const n = (s: string) => db.subs.filter(x => x.status === s).length; const uname = (id: string) => db.users.find(u => u.id === id)?.name || id.slice(-5); const bname = (id: string) => db.businesses.find(b => b.id === id)?.name;
  const run = async (a: string, d: Record<string, unknown>, ok: string) => { const r = await manage(a, d); toast(r.ok ? ok : r.error || "Failed", r.ok ? "ok" : "err"); };
  const act = async (id: string, approve: boolean) => { if (!(await confirm(approve ? "Approve and credit Green Coins?" : "Reject this submission?"))) return; await review(id, approve); toast(approve ? "Approved — coins credited" : "Submission rejected"); };
  const tbl = "w-full min-w-[640px] text-left text-sm"; const btn = "rounded-lg px-3 py-1";
  return (<Shell role="admin"><div className="space-y-6"><h1 className="text-3xl font-bold">Admin Dashboard</h1>
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4"><Stat label="Registered citizens" value={db.users.filter(u => u.role === "citizen").length} /><Stat label="Businesses" value={db.businesses.length} /><Stat label="Waste collected (kg)" value={db.subs.filter(s => s.status === "Approved").reduce((a, s) => a + s.weight, 0).toFixed(1)} /><Stat label="Coins distributed" value={db.txs.filter(t => t.type === "earned").reduce((a, t) => a + t.amount, 0)} /><Stat label="Approved" value={n("Approved")} /><Stat label="Pending verification" value={n("Pending Review")} /><Stat label="Rejected" value={n("Rejected")} /></div>
    <div className="flex flex-wrap gap-2">{TABS.map(t => <button key={t} onClick={() => setTab(t)} className={`rounded-full px-4 py-1.5 text-sm ${tab === t ? "bg-[#3A8D5D] text-white" : "bg-white"}`}>{t}</button>)}</div>
    <Card className="overflow-x-auto">
      {tab === "Submissions" && (db.subs.length === 0 ? <Empty text="No submissions yet." /> : <table className={tbl}><tbody>{db.subs.map(s => <tr key={s.id} className="border-t"><td className="py-2"><img src={s.image} onClick={() => setPv(s.image)} className="h-14 w-14 cursor-pointer rounded-lg object-cover" alt="" /></td><td>{uname(s.userId)}</td><td>{s.category} · {s.weight}kg</td><td className="py-2">
  <div className="space-y-1">
    <p className="text-xs opacity-60">
      Recorded prediction
    </p>

    <p className="font-semibold">
      {s.predictedCategory}
    </p>

    <p
      className={`text-xs font-medium ${
        s.confidence >= 0.85
          ? "text-[#3A8D5D]"
          : "text-amber-600"
      }`}
    >
      Confidence: {(s.confidence * 100).toFixed(2)}%
    </p>

    {s.confidence < 0.85 && (
      <p className="rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-700">
        Low confidence
      </p>
    )}

    {s.category !== s.predictedCategory && (
      <p className="rounded-md bg-red-50 px-2 py-1 text-xs text-red-700">
        Category mismatch
      </p>
    )}

    <p className="text-xs opacity-60">
      Manual verification required
    </p>
  </div>
</td><td><Badge s={s.status} /></td><td>{s.status === "Pending Review" && <span className="flex gap-1"><button onClick={() => act(s.id, true)} className={`${btn} bg-[#3A8D5D] text-white`}>Approve</button><button onClick={() => act(s.id, false)} className={`${btn} bg-red-100 text-red-700`}>Reject</button></span>}</td></tr>)}</tbody></table>)}
      {tab === "Users" && <table className={tbl}><tbody>{db.users.map(u => <tr key={u.id} className="border-t"><td className="py-2">{u.name}</td><td>{u.email}</td><td><select value={u.role} onChange={e => run("setRole", { id: u.id, role: e.target.value as Role }, "Role updated")} className="rounded-lg border p-1"><option value="citizen">citizen</option><option value="business">business</option><option value="admin">admin</option></select></td><td><button onClick={async () => (await confirm(`Delete ${u.name}?`)) && run("deleteUser", { id: u.id }, "User deleted")} className={`${btn} bg-red-100 text-red-700`}>Delete</button></td></tr>)}</tbody></table>}
      {tab === "Businesses" && <><div className="mb-3 flex flex-wrap gap-2">{(["name", "category", "location", "ownerEmail"] as const).map(k => <input key={k} placeholder={k === "ownerEmail" ? "Owner email (optional)" : k} value={bf[k]} onChange={e => setBf({ ...bf, [k]: e.target.value })} className="rounded-xl border p-2 text-sm" />)}<button onClick={async () => { await run("createBusiness", bf, "Business added"); setBf({ name: "", category: "", location: "", ownerEmail: "" }); }} className={`${btn} bg-[#3A8D5D] text-white`}>Add business</button></div>
        <table className={tbl}><tbody>{db.businesses.map(b => <tr key={b.id} className="border-t"><td className="py-2">{b.name}</td><td>{b.category}</td><td>{b.location}</td><td><button onClick={async () => (await confirm(`Delete ${b.name}?`)) && run("deleteBusiness", { id: b.id }, "Business deleted")} className={`${btn} bg-red-100 text-red-700`}>Delete</button></td></tr>)}</tbody></table></>}
      {tab === "Offers" && <table className={tbl}><tbody>{db.rewards.map(r => <tr key={r.id} className="border-t"><td className="py-2">{bname(r.businessId)}</td><td>{r.title}</td><td>{r.coinCost} coins</td><td>{r.availableQuantity} left</td><td><button onClick={() => run("updateOffer", { id: r.id, active: !r.active }, "Offer updated")} className={`${btn} bg-[#A8D5B5]`}>{r.active ? "Deactivate" : "Activate"}</button></td><td><button onClick={async () => (await confirm("Delete offer?")) && run("deleteOffer", { id: r.id }, "Offer removed")} className={`${btn} bg-red-100 text-red-700`}>Delete</button></td></tr>)}</tbody></table>}
      {tab === "Transactions" && (db.txs.length === 0 ? <Empty text="No transactions yet." /> : <table className={tbl}><tbody>{db.txs.map(t => <tr key={t.id} className="border-t"><td className="py-2">{uname(t.userId)}</td><td>{t.description}</td><td>{new Date(t.createdAt).toLocaleString()}</td><td className={`text-right font-bold ${t.type === "earned" ? "text-[#3A8D5D]" : "text-red-600"}`}>{t.type === "earned" ? "+" : "−"}{t.amount}</td></tr>)}</tbody></table>)}
    </Card>
    {pv && <Modal onClose={() => setPv("")}><img src={pv} className="max-h-[80vh] rounded-xl" alt="" /></Modal>}
  </div></Shell>);
}
