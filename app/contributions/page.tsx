"use client";
import { useState } from "react"; import Shell, { Card } from "@/components/Shell"; import { Badge, Empty, Modal, CAT_ICON } from "@/components/ui"; import { useDB, me } from "@/lib/store";
const F = ["All", "Approved", "Pending Review", "Rejected"];
export default function Contributions() {
  const db = useDB(); const u = db && me(db); const [f, setF] = useState("All"); const [pv, setPv] = useState("");
  const list = db && u ? db.subs.filter(s => s.userId === u.id && (f === "All" || s.status === f)) : [];
  return (<Shell role="citizen"><div className="space-y-5"><h1 className="text-3xl font-bold">My Contributions</h1>
    <div className="flex flex-wrap gap-2">{F.map(x => <button key={x} onClick={() => setF(x)} className={`rounded-full px-4 py-1.5 text-sm ${f === x ? "bg-[#3A8D5D] text-white" : "bg-white"}`}>{x === "Pending Review" ? "Pending" : x}</button>)}</div>
    {list.length === 0 ? <Empty text="No contributions in this view yet." /> : <Card className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead className="opacity-60"><tr><th className="p-2">Image</th><th>Category</th><th>Weight</th><th>Date</th><th>Status</th><th className="text-right">Coins</th></tr></thead><tbody>
      {list.map(s => { const I = CAT_ICON[s.category]; return <tr key={s.id} className="border-t"><td className="p-2"><img onClick={() => setPv(s.image)} src={s.image} className="h-12 w-12 cursor-pointer rounded-lg object-cover" alt="" /></td><td><span className="flex items-center gap-1"><I size={14} />{s.category}</span></td><td>{s.weight} kg</td><td>{new Date(s.createdAt).toLocaleDateString()}</td><td><Badge s={s.status} /></td><td className="text-right font-bold text-[#3A8D5D]">+{s.coinsEarned}</td></tr>; })}</tbody></table></Card>}
    {pv && <Modal onClose={() => setPv("")}><img src={pv} className="max-h-[80vh] rounded-xl" alt="" /></Modal>}
  </div></Shell>);
}
