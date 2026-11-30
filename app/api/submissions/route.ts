import { NextResponse } from "next/server"; import { prisma } from "@/lib/db"; import { getUser } from "@/lib/session"; import { mockAI } from "@/lib/ai"; import { CATS } from "@/lib/types";
export async function POST(req: Request) {
  const u = await getUser(); if (!u || u.role !== "citizen") return NextResponse.json({ error: "Citizens only" }, { status: 403 });
  const b = await req.json();
  if (!CATS.includes(b.category) || !(b.weight > 0 && b.weight < 1000) || typeof b.image !== "string" || !b.image.startsWith("data:image/") || b.image.length > 2_000_000) return NextResponse.json({ error: "Invalid submission" }, { status: 400 });
  const { predicted, confidence } = mockAI(b.category, String(b.hint || ""));
  const status = confidence < 0.65 ? "Rejected" : "Pending Review"; // admin gives final approval
  const sub = await prisma.submission.create({ data: { userId: u.id, image: b.image, category: b.category, predictedCategory: predicted, weight: b.weight, confidence, status, note: String(b.note || "").slice(0, 300) } });
  return NextResponse.json({ sub });
}
