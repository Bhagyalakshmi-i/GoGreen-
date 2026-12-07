export type Role = "citizen" | "business" | "admin";
export type Cat = "Plastic" | "Paper" | "Metal" | "Glass" | "Organic" | "E-waste" | "General";
export type Status = "Approved" | "Pending Review" | "Rejected";
export const CATS: Cat[] = ["Plastic", "Paper", "Metal", "Glass", "Organic", "E-waste", "General"];
export const RATE: Record<Cat, number> = { Plastic: 10, Paper: 8, Metal: 15, Glass: 10, Organic: 5, "E-waste": 20, General: 0 };
export type User = { id: string; name: string; email: string; role: Role; createdAt: string };
export type Sub = { id: string; userId: string; image: string; category: Cat; predictedCategory: Cat; weight: number; confidence: number; status: Status; coinsEarned: number; note: string; createdAt: string };
export type Tx = { id: string; userId: string; type: "earned" | "redeemed"; amount: number; description: string; createdAt: string };
export type Business = { id: string; name: string; description: string; location: string; category: string; ownerId: string | null };
export type Reward = { id: string; businessId: string; title: string; description: string; coinCost: number; availableQuantity: number; active: boolean };
export type Redemption = { id: string; userId: string; rewardId: string; voucherCode: string; status: string; createdAt: string };
export type DB = { users: User[]; subs: Sub[]; txs: Tx[]; businesses: Business[]; rewards: Reward[]; redemptions: Redemption[]; session: string | null };

// Green Hub challenge types

export type ChallengePeriod =
  | "ONCE"
  | "DAILY"
  | "WEEKLY"
  | "MONTHLY";

export type ChallengeMetric =
  | "CONTRIBUTION_COUNT"
  | "TOTAL_WEIGHT"
  | "CATEGORY_WEIGHT"
  | "DISTINCT_CATEGORIES"
  | "WEEKLY_STREAK";

export type GreenChallenge = {
  id: string;
  title: string;
  description: string;
  icon: string;
  metric: ChallengeMetric;
  period: ChallengePeriod;
  category: string | null;
  target: number;
  bonusCoins: number;

  periodKey: string;
  progress: number;
  completed: boolean;
  completedAt: string | null;
  bonusAwarded: number;
  resetsAt: string | null;
};

export type GreenAchievement = {
  badgeKey: string;
  unlockedAt: string;
};

export type GreenHubData = {
  challenges: GreenChallenge[];
  achievements: GreenAchievement[];
  totalBonusCoins: number;
  serverTime: string;
};
