
import type { Sub } from "./types";

// Green Levels
export const LEVELS = [
  { name: "Green Beginner", minXP: 0, icon: "🌱" },
  { name: "Eco Explorer", minXP: 500, icon: "🌿" },
  { name: "Earth Protector", minXP: 1500, icon: "🌳" },
  { name: "Green Champion", minXP: 3000, icon: "🏆" },
  { name: "Planet Hero", minXP: 5000, icon: "🌍" },
];

// Calculate XP using approved contributions only
export function calculateXP(subs: Sub[]) {
  return subs
    .filter(s => s.status === "Approved")
    .reduce((total, s) => {
      const xp = Math.min(
        100,
        10 + Math.floor(s.weight * 2)
      );

      return total + xp;
    }, 0);
}

// Determine current level and progress
export function getLevel(xp: number) {
  let index = 0;

  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i].minXP) {
      index = i;
    }
  }

  const current = LEVELS[index];
  const next = LEVELS[index + 1] ?? null;

  const progress = next
    ? ((xp - current.minXP) /
        (next.minXP - current.minXP)) * 100
    : 100;

  return {
    ...current,
    level: index + 1,
    next,
    progress: Math.max(0, Math.min(100, progress)),
    remainingXP: next ? next.minXP - xp : 0,
  };
}

// Monday-based week in Indian Standard Time
function getWeekStart(date: Date) {
  const ist = new Date(
    date.getTime() + 330 * 60 * 1000
  );

  ist.setUTCHours(0, 0, 0, 0);

  const day = ist.getUTCDay();
  const offset = (day + 6) % 7;

  ist.setUTCDate(ist.getUTCDate() - offset);

  return ist.getTime();
}

// Calculate consecutive recycling weeks
export function getWeeklyStreak(subs: Sub[]) {
  const approved = subs.filter(
    s => s.status === "Approved"
  );

  const weeks = new Set(
    approved.map(s =>
      getWeekStart(new Date(s.createdAt))
    )
  );

  const WEEK = 7 * 24 * 60 * 60 * 1000;

  let current = getWeekStart(new Date());

  // Give users the current week to maintain their streak
  if (!weeks.has(current)) {
    current -= WEEK;
  }

  let streak = 0;

  while (weeks.has(current)) {
    streak++;
    current -= WEEK;
  }

  return streak;
}

// Calculate achievement badges
export function getAchievements(subs: Sub[]) {
  const approved = subs.filter(
    s => s.status === "Approved"
  );

  const totalWeight = approved.reduce(
    (sum, s) => sum + s.weight,
    0
  );

  const paperWeight = approved
    .filter(s => s.category === "Paper")
    .reduce((sum, s) => sum + s.weight, 0);

  const plasticWeight = approved
    .filter(s => s.category === "Plastic")
    .reduce((sum, s) => sum + s.weight, 0);

  const categories = new Set(
    approved.map(s => s.category)
  ).size;

  const streak = getWeeklyStreak(subs);

  return [
    {
      id: "first-step",
      name: "First Step",
      icon: "🌱",
      description: "Complete your first approved contribution",
      unlocked: approved.length >= 1,
    },
    {
      id: "plastic-warrior",
      name: "Plastic Warrior",
      icon: "♻️",
      description: "Recycle 10 kg of plastic",
      unlocked: plasticWeight >= 10,
    },
    {
      id: "paper-saver",
      name: "Paper Saver",
      icon: "📦",
      description: "Recycle 10 kg of paper",
      unlocked: paperWeight >= 10,
    },
    {
      id: "tech-recycler",
      name: "Tech Recycler",
      icon: "💻",
      description: "Recycle your first e-waste item",
      unlocked: approved.some(
        s => s.category === "E-waste"
      ),
    },
    {
      id: "segregation-master",
      name: "Segregation Master",
      icon: "🏅",
      description: "Recycle 5 different waste categories",
      unlocked: categories >= 5,
    },
    {
      id: "on-fire",
      name: "On Fire",
      icon: "🔥",
      description: "Maintain a 4-week recycling streak",
      unlocked: streak >= 4,
    },
    {
      id: "recycling-pro",
      name: "Recycling Pro",
      icon: "🏆",
      description: "Recycle 50 kg of waste",
      unlocked: totalWeight >= 50,
    },
    {
      id: "earth-guardian",
      name: "Earth Guardian",
      icon: "🌍",
      description: "Recycle 100 kg of waste",
      unlocked: totalWeight >= 100,
    },
    {
      id: "planet-hero",
      name: "Planet Hero",
      icon: "💚",
      description: "Earn 5,000 lifetime XP",
      unlocked: calculateXP(subs) >= 5000,
    },
  ];
}

// Combine all Green Hub statistics
export function getGreenStats(subs: Sub[]) {
  const approved = subs.filter(
    s => s.status === "Approved"
  );

  const xp = calculateXP(subs);
  const achievements = getAchievements(subs);

  return {
    xp,
    level: getLevel(xp),
    streak: getWeeklyStreak(subs),
    achievements,
    unlockedCount: achievements.filter(
      a => a.unlocked
    ).length,
    totalContributions: approved.length,
    totalWeight: approved.reduce(
      (sum, s) => sum + s.weight,
      0
    ),
    lifetimeCoins: approved.reduce(
      (sum, s) => sum + s.coinsEarned,
      0
    ),
  };
}
