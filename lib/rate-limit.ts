
import { createHmac } from "crypto";
import { prisma } from "./db";

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

function getKey(email: string): string {
  const secret = process.env.SESSION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("Secure SESSION_SECRET required");
  }

  return createHmac("sha256", secret)
    .update(`login:${email.trim().toLowerCase()}`)
    .digest("hex");
}

// Atomically reserve a login attempt before
// checking the password.
export async function checkLoginLimit(email: string) {
  const key = getKey(email);

  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + WINDOW_MS
  );

  const rows = await prisma.$queryRaw<
    { attempts: number; blockedUntil: Date | null }[]
  >`
    INSERT INTO "LoginAttempt"
      ("key", "attempts", "windowStart",
       "blockedUntil", "updatedAt")
    VALUES
      (${key}, 1, ${now}, NULL, ${now})

    ON CONFLICT ("key") DO UPDATE SET

      "attempts" = CASE
        WHEN "LoginAttempt"."blockedUntil" > ${now}
          THEN "LoginAttempt"."attempts"
        WHEN "LoginAttempt"."windowStart"
          <= ${new Date(now.getTime() - WINDOW_MS)}
          THEN 1
        ELSE "LoginAttempt"."attempts" + 1
      END,

      "windowStart" = CASE
        WHEN "LoginAttempt"."blockedUntil" > ${now}
          THEN "LoginAttempt"."windowStart"
        WHEN "LoginAttempt"."windowStart"
          <= ${new Date(now.getTime() - WINDOW_MS)}
          THEN ${now}
        ELSE "LoginAttempt"."windowStart"
      END,

      "blockedUntil" = CASE
        WHEN "LoginAttempt"."blockedUntil" > ${now}
          THEN "LoginAttempt"."blockedUntil"
        WHEN "LoginAttempt"."windowStart"
          <= ${new Date(now.getTime() - WINDOW_MS)}
          THEN NULL
        WHEN "LoginAttempt"."attempts" >= ${MAX_ATTEMPTS}
          THEN ${expiresAt}
        ELSE NULL
      END,

      "updatedAt" = ${now}

    RETURNING "attempts", "blockedUntil"
  `;

  const record = rows[0];

  const blocked =
    record.blockedUntil !== null &&
    record.blockedUntil.getTime() > now.getTime();

  return {
    allowed: !blocked,
    remaining: blocked
      ? 0
      : Math.max(0, MAX_ATTEMPTS - record.attempts),

    retryAfter: blocked
      ? Math.ceil(
          (record.blockedUntil!.getTime() -
            now.getTime()) / 1000
        )
      : 0,
  };
}

// Reset attempts after successful authentication.
export async function resetLoginAttempts(email: string) {
  await prisma.loginAttempt.deleteMany({
    where: {
      key: getKey(email),
    },
  });
}

// Remove expired records during scheduled maintenance.
export async function cleanupLoginAttempts() {
  const cutoff = new Date(
    Date.now() - 24 * 60 * 60 * 1000
  );

  return prisma.loginAttempt.deleteMany({
    where: {
      updatedAt: {
        lt: cutoff,
      },
    },
  });
}
