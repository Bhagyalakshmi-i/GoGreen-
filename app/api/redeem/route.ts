import { NextResponse } from "next/server"; import { randomBytes } from "crypto"; import { prisma } from "@/lib/db"; import { getUser } from "@/lib/session";
export async function POST(req: Request) {
  const u = await getUser(); if (!u || u.role !== "citizen") return NextResponse.json({ error: "Citizens only" }, { status: 403 });
  const { rewardId } = await req.json();
  try {
    const code = await prisma.$transaction(async tx => {
      const r = await tx.reward.findUnique({ where: { id: rewardId }, include: { business: true } }); if (!r || !r.active) throw new Error("Reward not available");
      const agg = await tx.coinTransaction.groupBy({ by: ["type"], where: { userId: u.id }, _sum: { amount: true } });
      const bal = (agg.find(a => a.type === "earned")?._sum.amount ?? 0) - (agg.find(a => a.type === "redeemed")?._sum.amount ?? 0);
      if (bal < r.coinCost) throw new Error("Insufficient Green Coins");
      const dec = await tx.reward.updateMany({ where: { id: r.id, availableQuantity: { gt: 0 } }, data: { availableQuantity: { decrement: 1 } } });
      if (!dec.count) throw new Error("Out of stock");
      const voucherCode = "GG-" + randomBytes(4).toString("hex").toUpperCase();
      await tx.redemption.create({ data: { userId: u.id, rewardId: r.id, voucherCode } });
      await tx.coinTransaction.create({ data: { userId: u.id, type: "redeemed", amount: r.coinCost, description: `${r.title} at ${r.business.name}` } });
      return voucherCode;
}, {
  isolationLevel: "Serializable"
});
    return NextResponse.json({ code });
  } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }); }
}
