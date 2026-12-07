
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/session";
import { getChallengePeriod } from "@/lib/reward-engine";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (user.role !== "citizen") {
      return NextResponse.json(
        { error: "Citizen access only" },
        { status: 403 }
      );
    }

    const now = new Date();

    const [
      challenges,
      userChallenges,
      achievements,
      bonusTotal,
    ] = await Promise.all([
      prisma.challenge.findMany({
        where: {
          active: true,
          startsAt: { lte: now },
          OR: [
            { endsAt: null },
            { endsAt: { gt: now } },
          ],
        },
        orderBy: { createdAt: "asc" },
      }),

      prisma.userChallenge.findMany({
        where: {
          userId: user.id,
        },
      }),

      prisma.userAchievement.findMany({
        where: {
          userId: user.id,
        },
        select: {
          badgeKey: true,
          unlockedAt: true,
        },
      }),

      prisma.coinTransaction.aggregate({
        where: {
          userId: user.id,
          type: "earned",
          challengeCompletionId: {
            not: null,
          },
        },
        _sum: {
          amount: true,
        },
      }),
    ]);

    const progressMap = new Map(
      userChallenges.map(item => [
        `${item.challengeId}:${item.periodKey}`,
        item,
      ])
    );

    const result = challenges.map(challenge => {
      const period = getChallengePeriod(
        challenge.period,
        now
      );

      const record = progressMap.get(
        `${challenge.id}:${period.key}`
      );

      let resetsAt: Date | null =
        challenge.period === "ONCE"
          ? null
          : period.end;

      if (
        challenge.endsAt &&
        (!resetsAt || challenge.endsAt < resetsAt)
      ) {
        resetsAt = challenge.endsAt;
      }

      return {
        id: challenge.id,
        title: challenge.title,
        description: challenge.description,
        icon: challenge.icon,
        metric: challenge.metric,
        period: challenge.period,
        category: challenge.category,
        target: challenge.target,
        bonusCoins: challenge.bonusCoins,

        periodKey: period.key,
        progress: record?.progress ?? 0,
        completed: record?.completed ?? false,
        completedAt: record?.completedAt ?? null,
        bonusAwarded: record?.bonusAwarded ?? 0,
        resetsAt,
      };
    });

    return NextResponse.json(
        {
          challenges: result,
          achievements,
          totalBonusCoins: bonusTotal._sum.amount ?? 0,
          serverTime: now.toISOString(),
        },
        {
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "private, no-store",
          },
        }
      );

  } catch (error) {
    console.error("[API/CHALLENGES]", error);

    return NextResponse.json(
      { error: "Unable to load challenges" },
      { status: 500 }
    );
  }
}
