"use client";
import { getGreenStats } from "@/lib/gamification";
import Link from "next/link"; import Shell, { Stat, Card } from "@/components/Shell"; import { MonthlyChart, CategoryPie } from "@/components/Charts"; import { Empty, Badge } from "@/components/ui"; import { useDB, me, balance } from "@/lib/store";
export default function Dash() {
  const db = useDB(); const u = db && me(db); const mine = db && u ? db.subs.filter(s => s.userId === u.id) : [];
  const green = getGreenStats(mine);
  const ok = mine.filter(s => s.status === "Approved"); const kg = ok.reduce((a, s) => a + s.weight, 0);
  const acts = db && u ? [...mine.map(s => ({ t: s.createdAt, text: `Uploaded ${s.weight}kg ${s.category}`, b: s.status })), ...db.txs.filter(t => t.userId === u.id).map(t => ({ t: t.createdAt, text: t.description, b: t.type === "earned" ? `+${t.amount}` : `−${t.amount}` }))].sort((a, b) => +new Date(b.t) - +new Date(a.t)).slice(0, 6) : [];
  return (<Shell role="citizen">{db && u && <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-3xl font-bold">Welcome back, {u.name.split(" ")[0]} 🌱</h1><p className="opacity-70">Here is your recycling impact.</p></div><Link href="/upload" className="rounded-full bg-[#3A8D5D] px-5 py-2 text-white">+ Quick upload</Link></div>
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4"><Stat label="Green Coins" value={balance(db, u.id)} /><Stat label="Waste submitted" value={`${mine.reduce((a, s) => a + s.weight, 0).toFixed(1)} kg`} /><Stat label="Approved" value={ok.length} /><Stat label="Pending" value={mine.filter(s => s.status === "Pending Review").length} /></div>

<Card className="!bg-gradient-to-r from-[#253B2C] to-[#3A8D5D] text-white">
  <div className="flex flex-wrap items-center justify-between gap-4">
    <div className="flex items-center gap-4">
      <div className="grid h-16 w-16 place-items-center rounded-2xl bg-white/10 text-4xl">
        {green.level.icon}
      </div>

      <div>
        <p className="text-xs text-[#A8D5B5]">
          YOUR GREEN LEVEL
        </p>

        <h2 className="text-2xl font-bold">
          {green.level.name}
        </h2>

        <p className="text-sm text-white/80">
          Level {green.level.level} · {green.xp} XP
          {" · "}
          {green.streak}-week streak
        </p>
      </div>
    </div>

    <Link
      href="/green-hub"
      className="rounded-full bg-[#A8D5B5] px-5 py-2 text-sm font-semibold text-[#253B2C]"
    >
      Explore Green Hub →
    </Link>
  </div>

  <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/20">
    <div
      className="h-full rounded-full bg-[#A8D5B5] transition-all duration-700"
      style={{ width: `${green.level.progress}%` }}
    />
  </div>

  <p className="mt-2 text-xs text-white/80">
    {green.level.next
      ? `${green.level.remainingXP} XP to reach ${green.level.next.name}`
      : "Maximum level achieved!"}
  </p>
</Card>

    <Card className="flex flex-wrap gap-6"><div><div className="text-sm opacity-70">Waste recycled</div><b className="text-xl">{kg.toFixed(1)} kg</b></div><div><div className="text-sm opacity-70">CO₂ avoided (est.)</div><b className="text-xl">{(kg * 1.5).toFixed(1)} kg</b></div><div><div className="text-sm opacity-70">Trees equivalent (est.)</div><b className="text-xl">{(kg * 0.07).toFixed(2)}</b></div></Card>
    <div className="grid gap-4 md:grid-cols-2"><Card><h2 className="mb-2 font-semibold">Monthly recycling (kg)</h2><MonthlyChart subs={mine} /></Card><Card><h2 className="mb-2 font-semibold">Waste categories</h2><CategoryPie subs={mine} /></Card></div>
    <div className="grid gap-4 md:grid-cols-2"><Card><h2 className="mb-2 font-semibold">Recent activity</h2>{acts.length === 0 ? <Empty text="No activity yet. Upload your first waste!" /> : acts.map((a, i) => <div key={i} className="flex justify-between border-t py-2 text-sm"><span>{a.text}</span>{a.b.startsWith("+") || a.b.startsWith("−") ? <b>{a.b}</b> : <Badge s={a.b} />}</div>)}</Card>
      <Card><div className="mb-2 flex justify-between"><h2 className="font-semibold">Featured rewards</h2><Link href="/marketplace" className="text-sm underline">View all</Link></div>{db.rewards.filter(r => r.active).slice(0, 3).map(r => <div key={r.id} className="flex justify-between border-t py-2 text-sm"><span>{db.businesses.find(b => b.id === r.businessId)?.name} · {r.title}</span><b>{r.coinCost}</b></div>)}</Card></div>
  </div>}</Shell>);
}
