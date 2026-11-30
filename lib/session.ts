
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "./db";

const sig = (v: string) => {
  const secret = process.env.SESSION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("A secure SESSION_SECRET is required");
  }

  return createHmac("sha256", secret)
    .update(v)
    .digest("hex");
};
export async function setSession(id: string) {
  (await cookies()).set("gg_session", `${id}.${sig(id)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSession() {
  (await cookies()).delete("gg_session");
}

export async function getUser() {
  const c = (await cookies()).get("gg_session")?.value;

  if (!c) return null;

  const parts = c.split(".");
  if (parts.length !== 2) return null;

  const [id, s] = parts;

  if (!id || !/^[a-f0-9]{64}$/.test(s)) {
    return null;
  }

  if (
    !timingSafeEqual(
      Buffer.from(s, "hex"),
      Buffer.from(sig(id), "hex")
    )
  ) {
    return null;
  }

  return prisma.user.findUnique({
    where: { id },
  });
}
