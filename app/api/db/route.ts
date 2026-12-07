
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const sel = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
};

export async function GET() {
  const started = Date.now();
  let stage = "Authentication";

  try {
    const u = await getUser();

    stage = "Fetching businesses and rewards";

    const [businesses, rewards] = await Promise.all([
      prisma.business.findMany(),
      prisma.reward.findMany(),
    ]);

    if (!u) {
      return NextResponse.json({
        session: null,
        users: [],
        subs: [],
        txs: [],
        redemptions: [],
        businesses,
        rewards,
      });
    }

    stage = "Fetching authenticated user data";

    const where =
      u.role === "admin" ? {} : { userId: u.id };

    const order = {
      orderBy: { createdAt: "desc" as const },
    };

    const [users, subs, txs, redemptions] =
      await Promise.all([
        prisma.user.findMany({
          select: sel,
          where:
            u.role === "admin" ? {} : { id: u.id },
        }),

        prisma.submission.findMany({
          where:
            u.role === "business"
              ? { id: "none" }
              : where,
          ...order,
        }),

        prisma.coinTransaction.findMany({
          where:
            u.role === "business"
              ? { id: "none" }
              : where,
          ...order,
        }),

        prisma.redemption.findMany({
          where:
            u.role === "business"
              ? {
                  reward: {
                    business: { ownerId: u.id },
                  },
                }
              : where,
          ...order,
        }),
      ]);

    return NextResponse.json({
      session: u.id,
      users,
      subs,
      txs,
      redemptions,
      businesses,
      rewards,
    });

  } catch (error) {
    console.error("[API/DB] Failed at:", stage);
    console.error("[API/DB] Error:", error);

    return NextResponse.json(
      { error: "Unable to fetch database information" },
      { status: 500 }
    );

  } finally {
    console.log(
      `[API/DB] Duration: ${Date.now() - started}ms`
    );
  }
}
