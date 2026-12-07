
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "./db";

const COOKIE_NAME = "gg_session";

const SESSION_DURATION = 60 * 60 * 24 * 7;

// Generate a secure session signature
function sig(value: string): string {
  const secret = process.env.SESSION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "A secure SESSION_SECRET is required"
    );
  }

  return createHmac("sha256", secret)
    .update(value)
    .digest("hex");
}

// Create a signed session with expiration
export async function setSession(id: string) {
  const expiresAt =
    Math.floor(Date.now() / 1000) +
    SESSION_DURATION;

  const payload = `${id}.${expiresAt}`;

  const signature = sig(payload);

  const token = `${payload}.${signature}`;

  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION,
  });
}

// Remove the session cookie
export async function clearSession() {
  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

// Validate session and retrieve authenticated user
export async function getUser() {
  const cookieStore = await cookies();

  const token =
    cookieStore.get(COOKIE_NAME)?.value;

  if (!token || token.length > 512) {
    return null;
  }

  const parts = token.split(".");

  if (parts.length !== 3) {
    return null;
  }

  const [id, expiry, signature] = parts;

  // Validate token format
  if (
    !id ||
    !/^\d{1,12}$/.test(expiry) ||
    !/^[a-f0-9]{64}$/.test(signature)
  ) {
    return null;
  }

  const expiresAt = Number(expiry);

  if (!Number.isSafeInteger(expiresAt)) {
    return null;
  }

  // Verify signature
  const expectedSignature = sig(
    `${id}.${expiry}`
  );

  const validSignature = timingSafeEqual(
    Buffer.from(signature, "hex"),
    Buffer.from(expectedSignature, "hex")
  );

  if (!validSignature) {
    return null;
  }

  // Enforce server-side session expiration
  const now = Math.floor(Date.now() / 1000);

  if (expiresAt <= now) {
    return null;
  }

  // Retrieve the current user from the database
  return prisma.user.findUnique({
    where: { id },
  });
}
