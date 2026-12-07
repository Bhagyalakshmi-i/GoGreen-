
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/session";
import { RATE, Cat } from "@/lib/types";

import {
  evaluateChallenges,
  unlockAchievements,
} from "@/lib/reward-engine";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const u = await getUser();

  if (!u || u.role !== "admin") {
    return NextResponse.json(
      { error: "Admin only" },
      { status: 403 }
    );
  }

  const { approve } = await req.json();

  if (typeof approve !== "boolean") {
    return NextResponse.json(
      { error: "Invalid approval value" },
      { status: 400 }
    );
  }

  // Retry if simultaneous transactions conflict
  const MAX_RETRIES = 3;

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const result = await prisma.$transaction(
        async tx => {
          const s = await tx.submission.findUnique({
            where: { id },
          });

          if (!s || s.status !== "Pending Review") {
            throw new Error("Not reviewable");
          }

          const coins = approve
            ? Math.round(s.weight * RATE[s.category as Cat])
            : 0;

          const updated = await tx.submission.updateMany({
            where: {
              id: s.id,
              status: "Pending Review",
            },
            data: {
              status: approve ? "Approved" : "Rejected",
              coinsEarned: coins,
            },
          });

          if (updated.count !== 1) {
            throw new Error("Submission already reviewed");
          }

          let bonusCoins = 0;

          if (approve) {
            // Award regular recycling coins
            await tx.coinTransaction.create({
              data: {
                userId: s.userId,
                type: "earned",
                amount: coins,
                description:
                  `${s.weight}kg ${s.category} approved`,
                submissionId: s.id,
              },
            });

            const now = new Date();

            // Evaluate challenges and award bonus coins
            bonusCoins = await evaluateChallenges(
              tx,
              s.userId,
              now
            );

            // Permanently unlock eligible achievements
            await unlockAchievements(
              tx,
              s.userId,
              now
            );
          }

          return {
            ok: true,
            regularCoins: coins,
            bonusCoins,
            totalCoins: coins + bonusCoins,
          };
        },
        {
          isolationLevel: "Serializable",
          maxWait: 10000,
          timeout: 30000,
        }
      );

      return NextResponse.json(result);

    } catch (error) {
      const e = error as {
        code?: string;
        message?: string;
      };

      if (
        e.code === "P2034" &&
        attempt < MAX_RETRIES - 1
      ) {
        await new Promise(resolve =>
          setTimeout(resolve, 100 * (attempt + 1))
        );

        continue;
      }

      if (
        e.message === "Not reviewable" ||
        e.message === "Submission already reviewed"
      ) {
        return NextResponse.json(
          { error: e.message },
          { status: 409 }
        );
      }

      if (e.code === "P2034") {
        return NextResponse.json(
          { error: "Please retry the approval" },
          { status: 409 }
        );
      }

      console.error("Submission approval failed:", error);

      return NextResponse.json(
        { error: "Unable to review submission" },
        { status: 500 }
      );
    }
  }

  return NextResponse.json(
    { error: "Please retry the approval" },
    { status: 409 }
  );
}
