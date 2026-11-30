import { NextResponse } from "next/server"; import { prisma } from "@/lib/db"; import { getUser } from "@/lib/session"; import { RATE, Cat } from "@/lib/types";
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await getUser(); if (!u || u.role !== "admin") return NextResponse.json({ error: "Admin only" }, { status: 403 });
  const { approve } = await req.json();
  if (typeof approve !== "boolean") {
    return NextResponse.json(
      { error: "Invalid approval value" },
      { status: 400 }
    );
  }
  try {
    await prisma.$transaction(async tx => {
      const s = await tx.submission.findUnique({ where: { id:id } });
      if (!s || s.status !== "Pending Review") throw new Error("Not reviewable"); // blocks double review
      const coins = approve ? Math.round(s.weight * RATE[s.category as Cat]) : 0;
      const updated = await tx.submission.updateMany({
        where: {
          id: s.id,
          status: "Pending Review"
        },
        data: {
          status: approve ? "Approved" : "Rejected",
          coinsEarned: coins
        }
      });
      
      if (updated.count !== 1) {
        throw new Error("Submission already reviewed");
      }
      if (approve) await tx.coinTransaction.create({ data: { userId: s.userId, type: "earned", amount: coins, description: `${s.weight}kg ${s.category} approved`, submissionId: s.id } }); // unique submissionId = no duplicate credit
    });
    return NextResponse.json({ ok: true });
  } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 409 }); }
}
