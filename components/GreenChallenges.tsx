
"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Trophy,
  Clock,
  CheckCircle2,
  Coins,
  Target,
} from "lucide-react";
import type {
  GreenChallenge,
  GreenHubData,
  ChallengePeriod,
} from "@/lib/types";

type Filter = "ALL" | ChallengePeriod;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "DAILY", label: "Daily" },
  { value: "WEEKLY", label: "Weekly" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "ONCE", label: "Lifetime" },
];

const PERIOD_LABELS = {
  DAILY: "Daily",
  WEEKLY: "Weekly",
  MONTHLY: "Monthly",
  ONCE: "Lifetime",
};

function getUnit(challenge: GreenChallenge) {
  switch (challenge.metric) {
    case "TOTAL_WEIGHT":
    case "CATEGORY_WEIGHT":
      return " kg";

    case "DISTINCT_CATEGORIES":
      return " categories";

    case "WEEKLY_STREAK":
      return " weeks";

    default:
      return "";
  }
}

function getCountdown(
  resetsAt: string | null,
  now: number
) {
  if (!resetsAt) return "No time limit";

  const remaining =
    new Date(resetsAt).getTime() - now;

  if (remaining <= 0) return "Period ended";

  const seconds = Math.floor(remaining / 1000);
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  }

  return `${hours}h ${minutes}m ${secs}s`;
}

export default function GreenChallenges({
  data,
}: {
  data: GreenHubData;
}) {
  const [filter, setFilter] =
    useState<Filter>("ALL");

  const [now, setNow] = useState(
    () => new Date(data.serverTime).getTime()
  );

  useEffect(() => {
    const offset =
      new Date(data.serverTime).getTime() - Date.now();

    setNow(Date.now() + offset);

    const timer = setInterval(() => {
      setNow(Date.now() + offset);
    }, 1000);

    return () => clearInterval(timer);
  }, [data.serverTime]);

  const visibleChallenges = data.challenges.filter(
    challenge =>
      filter === "ALL" ||
      challenge.period === filter
  );

  const completedCount = data.challenges.filter(
    challenge => challenge.completed
  ).length;

  return (
    <section className="space-y-5">

      {/* Section heading */}

      <div>
        <h2 className="flex items-center gap-2 text-2xl font-bold">
          <Target className="text-[#3A8D5D]" />
          Green Challenges
        </h2>

        <p className="mt-1 text-sm opacity-70">
          Complete challenges and earn extra Green Coins.
        </p>
      </div>

      {/* Challenge summary */}

      <div className="grid gap-4 sm:grid-cols-2">

        <div className="rounded-3xl bg-gradient-to-br from-[#253B2C] to-[#3A8D5D] p-5 text-white">

          <Coins className="mb-3 text-[#A8D5B5]" />

          <p className="text-sm text-white/80">
            Lifetime bonus coins
          </p>

          <h3 className="mt-2 text-3xl font-bold">
            {data.totalBonusCoins} GC
          </h3>

        </div>

        <div className="rounded-3xl border border-[#A8D5B5] bg-[#F8FAF5] p-5">

          <Trophy className="mb-3 text-[#3A8D5D]" />

          <p className="text-sm opacity-70">
            Current challenges completed
          </p>

          <h3 className="mt-2 text-3xl font-bold text-[#253B2C]">
            {completedCount}/{data.challenges.length}
          </h3>

        </div>

      </div>

      {/* Challenge filters */}

      <div className="flex flex-wrap gap-2">

        {FILTERS.map(item => (
          <button
            key={item.value}
            type="button"
            aria-pressed={filter === item.value}
            onClick={() => setFilter(item.value)}
            className={`rounded-full px-5 py-2 text-sm font-medium transition-all ${
              filter === item.value
                ? "bg-[#253B2C] text-white"
                : "bg-[#E8F0E8] text-[#253B2C] hover:bg-[#A8D5B5]"
            }`}
          >
            {item.label}
          </button>
        ))}

      </div>

      {/* Challenge cards */}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

        {visibleChallenges.map((challenge, index) => {

          const percentage = challenge.target > 0
            ? Math.max(
                0,
                Math.min(
                  100,
                  (challenge.progress /
                    challenge.target) * 100
                )
              )
            : 0;

          return (
            <motion.div
              key={`${challenge.id}:${challenge.periodKey}`}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.3,
                delay: index * 0.05,
              }}
              whileHover={{ y: -4 }}
              className={`rounded-3xl border p-5 shadow-sm ${
                challenge.completed
                  ? "border-[#A8D5B5] bg-[#F8FAF5]"
                  : "border-gray-100 bg-white"
              }`}
            >

              {/* Icon and challenge period */}

              <div className="flex items-center justify-between">

                <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#A8D5B5]/40 text-3xl">
                  {challenge.icon}
                </div>

                <span className="rounded-full bg-[#E8F0E8] px-3 py-1 text-xs font-medium text-[#253B2C]">
                  {PERIOD_LABELS[challenge.period]}
                </span>

              </div>

              <h3 className="mt-4 text-lg font-bold">
                {challenge.title}
              </h3>

              <p className="mt-2 min-h-10 text-sm opacity-70">
                {challenge.description}
              </p>

              {/* Progress bar */}

              <div className="mt-5">

                <div className="mb-2 flex justify-between text-sm">

                  <span>Progress</span>

                  <span className="font-semibold">
                    {Number(challenge.progress.toFixed(2))}
                    /{challenge.target}
                    {getUnit(challenge)}
                  </span>

                </div>

                <div
                  role="progressbar"
                  aria-label={`${challenge.title} progress`}
                  aria-valuenow={Math.round(percentage)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-2.5 overflow-hidden rounded-full bg-[#E5EDE5]"
                >

                  <motion.div
                    initial={{ width: 0 }}
                    animate={{
                      width: `${percentage}%`,
                    }}
                    transition={{ duration: 0.7 }}
                    className="h-full rounded-full bg-[#3A8D5D]"
                  />

                </div>

              </div>

              {/* Bonus reward */}

              <div className="mt-5 flex items-center gap-2 text-[#3A8D5D]">

                <Coins size={18} />

                <span className="font-bold">
                  +{challenge.completed
                    ? challenge.bonusAwarded
                    : challenge.bonusCoins} GC
                </span>

              </div>

              {/* Completion status */}

              {challenge.completed ? (

                <div className="mt-4 flex items-center gap-2 rounded-xl bg-green-100 p-3 text-sm text-green-800">

                  <CheckCircle2 size={18} />
                  Completed · Reward credited

                </div>

              ) : (

                <div className="mt-4 rounded-xl bg-[#F8FAF5] p-3 text-sm text-[#253B2C]">
                  Challenge in progress
                </div>

              )}

              {/* Countdown timer */}

              <div className="mt-3 flex items-center gap-2 text-xs opacity-60">

                <Clock size={14} />

                {challenge.resetsAt
                  ? `Time left: ${getCountdown(
                      challenge.resetsAt,
                      now
                    )}`
                  : "No time limit"}

              </div>

            </motion.div>
          );
        })}

      </div>

      {visibleChallenges.length === 0 && (
        <div className="rounded-2xl bg-[#F8FAF5] p-8 text-center text-sm opacity-70">
          No active challenges in this category.
        </div>
      )}

    </section>
  );
}
