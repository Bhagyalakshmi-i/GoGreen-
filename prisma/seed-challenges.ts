
import "dotenv/config";
import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DIRECT_URL;

if (!connectionString) {
  throw new Error("DIRECT_URL is missing");
}

// Prevent accidental execution on production
const url = new URL(connectionString);

if (url.username !== "postgres.skjudevfndmxzfaztmmp") {
  throw new Error("Not connected to GoGreen development database");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const challenges = [
  {
    id: "first-green-step",
    title: "First Green Step",
    description: "Complete your first approved waste contribution.",
    icon: "🌱",
    metric: "CONTRIBUTION_COUNT",
    period: "ONCE",
    target: 1,
    bonusCoins: 25,
  },
  {
    id: "daily-green-action",
    title: "Daily Green Action",
    description: "Complete one approved contribution today.",
    icon: "☀️",
    metric: "CONTRIBUTION_COUNT",
    period: "DAILY",
    target: 1,
    bonusCoins: 10,
  },
  {
    id: "plastic-warrior",
    title: "Plastic Warrior",
    description: "Recycle 5 kg of plastic this week.",
    icon: "♻️",
    metric: "CATEGORY_WEIGHT",
    period: "WEEKLY",
    category: "Plastic",
    target: 5,
    bonusCoins: 100,
  },
  {
    id: "paper-saver",
    title: "Paper Saver",
    description: "Recycle 5 kg of paper this week.",
    icon: "📦",
    metric: "CATEGORY_WEIGHT",
    period: "WEEKLY",
    category: "Paper",
    target: 5,
    bonusCoins: 50,
  },
  {
    id: "green-week",
    title: "Green Week",
    description: "Complete 3 approved contributions this week.",
    icon: "🌿",
    metric: "CONTRIBUTION_COUNT",
    period: "WEEKLY",
    target: 3,
    bonusCoins: 75,
  },
  {
    id: "segregation-master",
    title: "Segregation Master",
    description: "Recycle 4 different waste categories this month.",
    icon: "🏅",
    metric: "DISTINCT_CATEGORIES",
    period: "MONTHLY",
    target: 4,
    bonusCoins: 150,
  },
  {
    id: "consistency-champion",
    title: "Consistency Champion",
    description: "Maintain a 4-week recycling streak.",
    icon: "🔥",
    metric: "WEEKLY_STREAK",
    period: "ONCE",
    target: 4,
    bonusCoins: 100,
  },
  {
    id: "earth-protector",
    title: "Earth Protector",
    description: "Recycle a total of 50 kg of waste.",
    icon: "🌍",
    metric: "TOTAL_WEIGHT",
    period: "ONCE",
    target: 50,
    bonusCoins: 250,
  },
] as const;

async function main() {
  for (const challenge of challenges) {
    await prisma.challenge.upsert({
      where: { id: challenge.id },
      update: {},
      create: {
        ...challenge,
        active: true,
      },
    });

    console.log(`Created or verified: ${challenge.title}`);
  }

  console.log("All default challenges are ready!");
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
