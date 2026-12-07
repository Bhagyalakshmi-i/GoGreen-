import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { setSession, clearSession } from "@/lib/session";

export async function POST(req: Request) {
  const b = await req.json();

  if (b.action === "logout") {
    await clearSession();
    return NextResponse.json({ ok: true });
  }

  const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";

  if (b.action === "register") {
    const name = typeof b.name === "string" ? b.name.trim() : "";
    const password = typeof b.password === "string" ? b.password : "";

    if (!name || !email || !password || password.length < 6) {
      return NextResponse.json(
        { error: "Name, email and 6+ char password required" },
        { status: 400 }
      );
    }

    if (await prisma.user.findUnique({ where: { email } })) {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 409 }
      );
    }

    if (!["citizen", "business"].includes(b.role)) {
      return NextResponse.json(
        { error: "Invalid registration role" },
        { status: 400 }
      );
    }

    const role = b.role;
    const u = await prisma.user.create({
      data: {
        name,
        email,
        role,
        passwordHash: await bcrypt.hash(password, 10),
      },
    });

    await setSession(u.id);
    return NextResponse.json({ user: { id: u.id, role: u.role } });
  }

  const password = typeof b.password === "string" ? b.password : "";
  const u = await prisma.user.findUnique({ where: { email } });

  if (!u || !(await bcrypt.compare(password, u.passwordHash))) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  await setSession(u.id);
  return NextResponse.json({ user: { id: u.id, role: u.role } });
}