import { NextResponse } from "next/server"; import bcrypt from "bcryptjs"; import { prisma } from "@/lib/db"; import { setSession, clearSession } from "@/lib/session";
export async function POST(req: Request) {
  const b = await req.json();
  if (b.action === "logout") { await clearSession(); return NextResponse.json({ ok: true }); }
  if (b.action === "register") {
    if (!b.name || !b.email || !b.password || b.password.length < 6) return NextResponse.json({ error: "Name, email and 6+ char password required" }, { status: 400 });
    if (await prisma.user.findUnique({ where: { email: b.email } })) return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    if (!["citizen", "business"].includes(b.role)) {
      return NextResponse.json(
        { error: "Invalid registration role" },
        { status: 400 }
      );
    }
    
    const role = b.role; // demo only: lock admin down in production
    const u = await prisma.user.create({ data: { name: b.name, email: b.email, role, passwordHash: await bcrypt.hash(b.password, 10) } });

    await setSession(u.id); return NextResponse.json({ user: { id: u.id, role: u.role } });
  }
  const u = await prisma.user.findUnique({ where: { email: b.email || "" } });
  if (!u || !(await bcrypt.compare(b.password || "", u.passwordHash))) return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  await setSession(u.id); return NextResponse.json({ user: { id: u.id, role: u.role } });
}
