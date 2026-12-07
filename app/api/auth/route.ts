
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { setSession, clearSession } from "@/lib/session";

import {
  checkLoginLimit,
  resetLoginAttempts,
} from "@/lib/rate-limit";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ALLOWED_ROLES = ["citizen", "business"];

const DUMMY_HASH = bcrypt.hashSync(
  "gogreen-invalid-account-placeholder",
  10
);

export async function POST(req: Request) {
  try {
    const b = await req.json().catch(() => null);

    if (
      !b ||
      typeof b !== "object" ||
      Array.isArray(b)
    ) {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 }
      );
    }

    if (
      !["login", "register", "logout"].includes(b.action)
    ) {
      return NextResponse.json(
        { error: "Invalid authentication action" },
        { status: 400 }
      );
    }

    // LOGOUT
    if (b.action === "logout") {
      await clearSession();

      return NextResponse.json({
        ok: true,
      });
    }

    const email =
      typeof b.email === "string"
        ? b.email.trim().toLowerCase()
        : "";

    const password =
      typeof b.password === "string"
        ? b.password
        : "";

    // EMAIL VALIDATION
    if (
      !email ||
      email.length > 254 ||
      !EMAIL_REGEX.test(email)
    ) {
      return NextResponse.json(
        { error: "Enter a valid email address" },
        { status: 400 }
      );
    }

    // PASSWORD VALIDATION
    if (
      !password ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return NextResponse.json(
        { error: "Invalid password length" },
        { status: 400 }
      );
    }

    // ==============================
    // REGISTER
    // ==============================

    if (b.action === "register") {
      const name =
        typeof b.name === "string"
          ? b.name.trim()
          : "";

      if (name.length < 2 || name.length > 100) {
        return NextResponse.json(
          {
            error:
              "Name must contain 2 to 100 characters",
          },
          { status: 400 }
        );
      }

      if (password.length < 8) {
        return NextResponse.json(
          {
            error:
              "Password must contain at least 8 characters",
          },
          { status: 400 }
        );
      }

      if (!ALLOWED_ROLES.includes(b.role)) {
        return NextResponse.json(
          { error: "Invalid registration role" },
          { status: 400 }
        );
      }

      const existingUser =
        await prisma.user.findUnique({
          where: { email },
        });

      if (existingUser) {
        return NextResponse.json(
          { error: "Email already registered" },
          { status: 409 }
        );
      }

      const passwordHash = await bcrypt.hash(
        password,
        10
      );

      const u = await prisma.user.create({
        data: {
          name,
          email,
          role: b.role,
          passwordHash,
        },
      });

      await setSession(u.id);

      return NextResponse.json({
        ok: true,
        user: {
          id: u.id,
          role: u.role,
        },
      });
    }

    // ==============================
    // LOGIN RATE LIMITING
    // ==============================

    const limit = await checkLoginLimit(email);

    if (!limit.allowed) {
      const minutes = Math.ceil(
        limit.retryAfter / 60
      );

      return NextResponse.json(
        {
          error:
            `Too many login attempts. Please try again in ${minutes} minute(s).`,
          retryAfter: limit.retryAfter,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(limit.retryAfter),
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // ==============================
    // LOGIN
    // ==============================

    const u = await prisma.user.findUnique({
      where: { email },
    });

    const validPassword = await bcrypt.compare(
      password,
      u?.passwordHash ?? DUMMY_HASH
    );

    if (!u || !validPassword) {
      return NextResponse.json(
        {
          error: "Invalid credentials",
        },
        { status: 401 }
      );
    }

    // Reset counter after successful login
    await resetLoginAttempts(email);

    await setSession(u.id);

    return NextResponse.json({
      ok: true,
      user: {
        id: u.id,
        role: u.role,
      },
    });

  } catch (error) {
    const e = error as {
      code?: string;
    };

    if (e.code === "P2002") {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 409 }
      );
    }

    console.error(
      "Authentication request failed:",
      e.code ?? "Unexpected error"
    );

    return NextResponse.json(
      {
        error:
          "Authentication service unavailable. Please try again.",
      },
      { status: 500 }
    );
  }
}
