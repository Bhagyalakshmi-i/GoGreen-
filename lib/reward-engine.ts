
import type { Prisma } from "@/generated/prisma/client";

const IST_OFFSET = 330 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

// Calculate challenge periods in Indian Standard Time
export function getChallengePeriod(
  period: string,
  now: Date
) {
  const ist = new Date(now.getTime() + IST_OFFSET);

  ist.setUTCHours(0, 0, 0, 0);

  if (period === "ONCE") {
    return {
      key: "lifetime",
      start: new Date(0),
      end: now,
    };
  }

  if (period === "WEEKLY") {
    const offset = (ist.getUTCDay() + 6) % 7;
    ist.setUTCDate(ist.getUTCDate() - offset);
  }

  if (period === "MONTHLY") {
    ist.setUTCDate(1);
  }

  const key = ist.toISOString().slice(0, 10);
  const start = new Date(ist.getTime() - IST_OFFSET);

  if (period === "MONTHLY") {
    ist.setUTCMonth(ist.getUTCMonth() + 1);
  } else {
    ist.setUTCDate(
      ist.getUTCDate() + (period === "WEEKLY" ? 7 : 1)
    );
  }

  const end = new Date(ist.getTime() - IST_OFFSET);

  return { key, start, end };
}

// Calculate current recycling streak
function calculateStreak(
  submissions: { createdAt: Date }[],
  now: Date
) {
  const weeks = new Set(
    submissions.map(
      s => getChallengePeriod("WEEKLY", s.createdAt).key
    )
  );

  let current = getChallengePeriod("WEEKLY", now).start;

  if (!weeks.has(getChallengePeriod("WEEKLY", current).key)) {
    current = new Date(current.getTime() - 7 * DAY);
  }

  let streak = 0;

  while (
    weeks.has(getChallengePeriod("WEEKLY", current).key)
  ) {
    streak++;
    current = new Date(current.getTime() - 7 * DAY);
  }

  return streak;
}

// Evaluate challenges after submission approval
export async function evaluateChallenges(
  tx: Prisma.TransactionClient,
  userId: string,
  now = new Date()
) {
  const challenges = await tx.challenge.findMany({
    where: {
      active: true,
      startsAt: { lte: now },
      OR: [
        { endsAt: null },
        { endsAt: { gt: now } },
      ],
    },
  });

  const submissions = await tx.submission.findMany({
    where: {
      userId,
      status: "Approved",
    },
    select: {
      category: true,
      weight: true,
      createdAt: true,
    },
  });

  let totalBonus = 0;

  for (const challenge of challenges) {
    const period = getChallengePeriod(
      challenge.period,
      now
    );

    const start = new Date(
      Math.max(
        period.start.getTime(),
        challenge.startsAt.getTime()
      )
    );

    const eligible = submissions.filter(
      s =>
        s.createdAt >= start &&
        s.createdAt < period.end &&
        (!challenge.endsAt ||
          s.createdAt < challenge.endsAt)
    );

    let progress = 0;

    switch (challenge.metric) {
      case "CONTRIBUTION_COUNT":
        progress = eligible.length;
        break;

      case "TOTAL_WEIGHT":
        progress = eligible.reduce(
          (sum, s) => sum + s.weight,
          0
        );
        break;

      case "CATEGORY_WEIGHT":
        progress = eligible
          .filter(s => s.category === challenge.category)
          .reduce((sum, s) => sum + s.weight, 0);
        break;

      case "DISTINCT_CATEGORIES":
        progress = new Set(
          eligible.map(s => s.category)
        ).size;
        break;

      case "WEEKLY_STREAK":
        progress = calculateStreak(eligible, now);
        break;
    }

    const existing = await tx.userChallenge.upsert({
      where: {
        userId_challengeId_periodKey: {
          userId,
          challengeId: challenge.id,
          periodKey: period.key,
        },
      },
      update: {},
      create: {
        userId,
        challengeId: challenge.id,
        periodKey: period.key,
        progress: 0,
      },
    });

    // Completed challenges must never pay twice
    if (existing.completed) continue;

    const completed = progress >= challenge.target;

    const updated = await tx.userChallenge.updateMany({
      where: {
        id: existing.id,
        completed: false,
      },
      data: {
        progress: Math.min(progress, challenge.target),
        completed,
        completedAt: completed ? now : null,
        bonusAwarded: completed ? challenge.bonusCoins : 0,
      },
    });

    if (completed && updated.count === 1) {
      await tx.coinTransaction.create({
        data: {
          userId,
          type: "earned",
          amount: challenge.bonusCoins,
          description: `Challenge completed: ${challenge.title}`,
          challengeCompletionId: existing.id,
        },
      });

      totalBonus += challenge.bonusCoins;
    }
  }

  return totalBonus;
}

// Permanently unlock achievement badges
export async function unlockAchievements(
  tx: Prisma.TransactionClient,
  userId: string,
  now = new Date()
) {
  const submissions = await tx.submission.findMany({
    where: {
      userId,
      status: "Approved",
    },
  });

  const totalWeight = submissions.reduce(
    (sum, s) => sum + s.weight,
    0
  );

  const plasticWeight = submissions
    .filter(s => s.category === "Plastic")
    .reduce((sum, s) => sum + s.weight, 0);

  const paperWeight = submissions
    .filter(s => s.category === "Paper")
    .reduce((sum, s) => sum + s.weight, 0);

  const categories = new Set(
    submissions.map(s => s.category)
  ).size;

  const xp = submissions.reduce(
    (sum, s) =>
      sum + Math.min(100, 10 + Math.floor(s.weight * 2)),
    0
  );

  const streak = calculateStreak(submissions, now);

  const badges = [
    { key: "first-step", unlocked: submissions.length >= 1 },
    { key: "plastic-warrior", unlocked: plasticWeight >= 10 },
    { key: "paper-saver", unlocked: paperWeight >= 10 },
    {
      key: "tech-recycler",
      unlocked: submissions.some(s => s.category === "E-waste"),
    },
    { key: "segregation-master", unlocked: categories >= 5 },
    { key: "on-fire", unlocked: streak >= 4 },
    { key: "recycling-pro", unlocked: totalWeight >= 50 },
    { key: "earth-guardian", unlocked: totalWeight >= 100 },
    { key: "planet-hero", unlocked: xp >= 5000 },
  ];

  for (const badge of badges) {
    if (!badge.unlocked) continue;

    await tx.userAchievement.upsert({
      where: {
        userId_badgeKey: {
          userId,
          badgeKey: badge.key,
        },
      },
      update: {},
      create: {
        userId,
        badgeKey: badge.key,
      },
    });
  }
}
