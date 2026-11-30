import { NextResponse } from "next/server"; import { prisma } from "@/lib/db"; import { getUser } from "@/lib/session";
export async function POST(req: Request) {
  const u = await getUser(); if (!u || u.role === "citizen") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const b = await req.json(); const admin = u.role === "admin";
  const ownReward = async (id: string) => { const r = await prisma.reward.findUnique({ where: { id }, include: { business: true } }); if (!r || (!admin && r.business.ownerId !== u.id)) throw new Error("Not allowed"); return r; };
  const needAdmin = () => { if (!admin) throw new Error("Admin only"); };
  try {
    switch (b.action) {
      case "createOffer": {
        const biz = admin ? await prisma.business.findUnique({ where: { id: b.businessId } }) : await prisma.business.findFirst({ where: { ownerId: u.id } });
        const cost = Math.floor(+b.coinCost), qty = Math.floor(+b.availableQuantity);
        if (!biz || !b.title || !(cost > 0) || !(qty >= 0)) throw new Error("Title, coin cost (>0) and quantity required");
        await prisma.reward.create({ data: { businessId: biz.id, title: String(b.title).slice(0, 80), description: String(b.description || "").slice(0, 200), coinCost: cost, availableQuantity: qty } }); break; }
      case "updateOffer": {
        const r = await ownReward(b.id); const d: Record<string, unknown> = {};
        if (b.coinCost !== undefined && Math.floor(+b.coinCost) > 0) d.coinCost = Math.floor(+b.coinCost);
        if (b.availableQuantity !== undefined && Math.floor(+b.availableQuantity) >= 0) d.availableQuantity = Math.floor(+b.availableQuantity);
        if (typeof b.active === "boolean") d.active = b.active;
        await prisma.reward.update({ where: { id: r.id }, data: d }); break; }
      case "deleteOffer": {
        const r = await ownReward(b.id);
        if (await prisma.redemption.count({ where: { rewardId: r.id } })) await prisma.reward.update({ where: { id: r.id }, data: { active: false } }); // keep history
        else await prisma.reward.delete({ where: { id: r.id } }); break; }
      case "markUsed": {
        const red = await prisma.redemption.findUnique({ where: { id: b.id } }); if (!red) throw new Error("Not found"); await ownReward(red.rewardId);
        await prisma.redemption.update({ where: { id: red.id }, data: { status: "Used" } }); break; }
      case "createBusiness": { needAdmin(); if (!b.name) throw new Error("Name required");
        const owner = b.ownerEmail ? await prisma.user.findUnique({ where: { email: b.ownerEmail } }) : null;
        await prisma.business.create({ data: { name: b.name, category: b.category || "General", location: b.location || "Demo City", description: b.description || "Demo partner (fictional)", ownerId: owner?.id ?? null } }); break; }
      case "deleteBusiness": { needAdmin();
        const rs = await prisma.reward.findMany({ where: { businessId: b.id }, select: { id: true } });
        if (await prisma.redemption.count({ where: { rewardId: { in: rs.map(r => r.id) } } })) throw new Error("Business has redemptions; deactivate its offers instead");
        await prisma.reward.deleteMany({ where: { businessId: b.id } }); await prisma.business.delete({ where: { id: b.id } }); break; }
      case "setRole": { needAdmin(); if (b.id === u.id) throw new Error("Cannot change your own role"); await prisma.user.update({ where: { id: b.id }, data: { role: b.role } }); break; }
      case "deleteUser": { needAdmin(); if (b.id === u.id) throw new Error("Cannot delete yourself"); await prisma.user.delete({ where: { id: b.id } }); break; }
      default: throw new Error("Unknown action");
    }
    return NextResponse.json({ ok: true });
  } catch (e) { const m = (e as Error).message; return NextResponse.json({ error: m.includes("Foreign key") ? "Record is in use and cannot be deleted" : m }, { status: 400 }); }
}
