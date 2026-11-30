import { NextResponse } from "next/server"; import { prisma } from "@/lib/db"; import { getUser } from "@/lib/session";
export const dynamic = "force-dynamic";
const sel = { id: true, name: true, email: true, role: true, createdAt: true };
export async function GET() {
  const u = await getUser();
  const [businesses, rewards] = await Promise.all([prisma.business.findMany(), prisma.reward.findMany()]);
  if (!u) return NextResponse.json({ session: null, users: [], subs: [], txs: [], redemptions: [], businesses, rewards });
  const where = u.role === "admin" ? {} : { userId: u.id }; const order = { orderBy: { createdAt: "desc" as const } };
  const [users, subs, txs, redemptions] = await Promise.all([
    prisma.user.findMany({ select: sel, where: u.role === "admin" ? {} : { id: u.id } }),
    prisma.submission.findMany({ where: u.role === "business" ? { id: "none" } : where, ...order }), prisma.coinTransaction.findMany({ where: u.role === "business" ? { id: "none" } : where, ...order }), prisma.redemption.findMany({ where: u.role === "business" ? { reward: { business: { ownerId: u.id } } } : where, ...order })]);
  return NextResponse.json({ session: u.id, users, subs, txs, redemptions, businesses, rewards });
}
