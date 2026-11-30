"use client";
import { useRouter } from "next/navigation"; import Shell, { Card } from "@/components/Shell"; import { useDB, me, balance, logout } from "@/lib/store";
export default function Profile() {
  const db = useDB(); const u = db && me(db); const r = useRouter();
  return (<Shell>{db && u && <div className="max-w-xl space-y-4"><h1 className="text-3xl font-bold">Profile</h1>
    <Card className="space-y-2"><div className="grid h-16 w-16 place-items-center rounded-full bg-[#3A8D5D] text-2xl font-bold text-white">{u.name[0]}</div>
      <p className="text-xl font-semibold">{u.name}</p><p>{u.email}</p><p className="capitalize">Role: {u.role === "business" ? "Business Partner" : u.role}</p><p>Member since {new Date(u.createdAt).toLocaleDateString()}</p>
      {u.role === "citizen" && <p>Green Coins: <b>{balance(db, u.id)}</b></p>}
      <button onClick={async () => { await logout(); r.push("/login"); }} className="mt-2 rounded-xl bg-[#3A8D5D] px-4 py-2 text-white">Logout</button></Card></div>}</Shell>);
}
