
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import GreenChallenges from "@/components/GreenChallenges";
import type { GreenHubData } from "@/lib/types";
import Shell, { Card, Stat } from "@/components/Shell";
import { Skeleton } from "@/components/ui";
import { useDB, me, balance } from "@/lib/store";
import { getGreenStats, LEVELS } from "@/lib/gamification";
import {
  Trophy,
  Flame,
  Lock,
  CheckCircle2,
  ArrowRight,
  Leaf,
  Sparkles,
} from "lucide-react";

export default function GreenHub() {
  const db = useDB();
  const u = db && me(db);

  const userId = u?.role === "citizen" ? u.id : null;

  const [challengeData, setChallengeData] =
    useState<GreenHubData | null>(null);

  const [challengeError, setChallengeError] =
    useState("");

  const [challengeLoading, setChallengeLoading] =
    useState(true);

  const [loadedUserId, setLoadedUserId] =
    useState<string | null>(null);

  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!userId) {
      setChallengeData(null);
      setLoadedUserId(null);
      return;
    }

    let active = true;
    let loading = false;
    let resetTimer: ReturnType<typeof setTimeout>;

    const controller = new AbortController();

    setChallengeData(null);
    setLoadedUserId(null);
    setChallengeLoading(true);

    async function loadChallenges() {
      if (!active || loading) return;

      loading = true;

      try {
        const response = await fetch("/api/challenges", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Unable to load challenges");
        }

        const data: GreenHubData = await response.json();

        if (!active) return;

        setChallengeData(data);
        setLoadedUserId(userId);
        setChallengeError("");

        clearTimeout(resetTimer);

        const serverTime =
          new Date(data.serverTime).getTime();

        const upcomingResets = data.challenges
          .filter(c => c.resetsAt !== null)
          .map(c => new Date(c.resetsAt!).getTime())
          .filter(time => time > serverTime);

        if (upcomingResets.length > 0) {
          const delay =
            Math.min(...upcomingResets) - serverTime;

          resetTimer = setTimeout(
            loadChallenges,
            Math.min(delay + 1000, 2147483647)
          );
        }

      } catch (error) {
        if (!active || controller.signal.aborted) return;

        console.error("Challenge loading failed:", error);

        setChallengeError(
          "Unable to load challenges. Please try again."
        );

      } finally {
        loading = false;

        if (active) {
          setChallengeLoading(false);
        }
      }
    }

    loadChallenges();

    window.addEventListener("focus", loadChallenges);
    window.addEventListener("gg-db", loadChallenges);

    return () => {
      active = false;
      controller.abort();
      clearTimeout(resetTimer);

      window.removeEventListener("focus", loadChallenges);
      window.removeEventListener("gg-db", loadChallenges);
    };

  }, [userId, retryCount]);

  const greenData =
    loadedUserId === userId ? challengeData : null;

  const mine = db && u
    ? db.subs.filter(s => s.userId === u.id)
    : [];

  const stats = getGreenStats(mine);
  const unlockedBadgeKeys = new Set(
    greenData?.achievements.map(
      achievement => achievement.badgeKey
    ) ?? []
  );

  const permanentAchievements =
    stats.achievements.map(badge => ({
      ...badge,
      unlocked: unlockedBadgeKeys.has(badge.id),
    }));

  const permanentUnlockedCount =
    permanentAchievements.filter(
      badge => badge.unlocked
    ).length;
  return (
    <Shell role="citizen">
      {!db || !u ? (
        <Skeleton className="h-64" />
      ) : u.role === "citizen" ? (
        <div className="space-y-6">

          {/* Page heading */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-3xl font-bold">
                Green Hub 🌱
              </h1>

              <p className="opacity-70">
                Small actions. Big impact. Greater rewards.
              </p>
            </div>

            <Link
              href="/upload"
              className="flex items-center gap-2 rounded-full bg-[#3A8D5D] px-5 py-3 text-white"
            >
              <Leaf size={18} />
              Recycle & Earn
            </Link>
          </div>

          {/* Level hero */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#253B2C] to-[#3A8D5D] p-6 text-white md:p-8">

            <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10" />
            <div className="pointer-events-none absolute -bottom-20 right-20 h-64 w-64 rounded-full bg-white/5" />

            <div className="relative">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="mb-3 flex items-center gap-2 text-sm text-[#A8D5B5]">
                    <Sparkles size={16} />
                    YOUR GREEN JOURNEY
                  </div>

                  <h2 className="text-3xl font-bold md:text-4xl">
                    {stats.level.name}
                  </h2>

                  <p className="mt-2 text-white/80">
                    Level {stats.level.level} · {stats.xp} lifetime XP
                  </p>
                </div>

                <div className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl bg-white/10 text-5xl md:h-28 md:w-28 md:text-6xl">
                  {stats.level.icon}
                </div>
              </div>

              <div className="mt-8">
                <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm">
                  <span>Level progress</span>

                  <span>
                    {stats.level.next
                      ? `${stats.xp} / ${stats.level.next.minXP} XP`
                      : "Maximum level reached"}
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-label="Level progress"
                  aria-valuenow={Math.round(stats.level.progress)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-3 overflow-hidden rounded-full bg-white/20"
                >
                  <div
                    className="h-full rounded-full bg-[#A8D5B5] transition-all duration-700"
                    style={{
                      width: `${stats.level.progress}%`,
                    }}
                  />
                </div>

                <p className="mt-3 text-sm text-white/80">
                  {stats.level.next
                    ? `${stats.level.remainingXP} XP to become ${stats.level.next.name}`
                    : "You have reached the highest Green Level!"}
                </p>
              </div>
            </div>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat
              label="Green Coins"
              value={balance(db, u.id)}
            />

            <Stat
              label="Lifetime XP"
              value={stats.xp}
            />

            <Stat
              label="Recycling streak"
              value={`${stats.streak} weeks`}
            />

            <Stat
              label="Badges unlocked"
              value={
              greenData
                ? `${permanentUnlockedCount}/${permanentAchievements.length}`
                 : "—"
                    }
            />
          </div>

          {/* Streak and impact */}
          <div className="grid gap-4 lg:grid-cols-2">

            <Card>
              <div className="flex items-center gap-2">
                <Flame className="text-orange-500" />
                <h2 className="text-lg font-semibold">
                  Recycling streak
                </h2>
              </div>

              <div className="my-5 text-4xl font-bold">
                {stats.streak}
                <span className="ml-2 text-lg font-normal opacity-60">
                  consecutive weeks
                </span>
              </div>

              <p className="text-sm opacity-70">
                Complete an approved recycling contribution
                every week to maintain your streak.
              </p>

              <div className="mt-5 grid grid-cols-4 gap-2">
                {[1, 2, 3, 4].map(week => (
                  <div
                    key={week}
                    className={`rounded-xl p-3 text-center ${
                      stats.streak >= week
                        ? "bg-[#A8D5B5]/50"
                        : "bg-[#F8FAF5]"
                    }`}
                  >
                    <div className="mb-2 flex justify-center">
                      {stats.streak >= week ? (
                        <CheckCircle2
                          size={24}
                          className="text-[#3A8D5D]"
                        />
                      ) : (
                        <Lock size={20} className="opacity-30" />
                      )}
                    </div>

                    <span className="text-xs">
                      Week {week}
                    </span>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <div className="flex items-center gap-2">
                <Leaf className="text-[#3A8D5D]" />
                <h2 className="text-lg font-semibold">
                  Your lifetime impact
                </h2>
              </div>

              <div className="mt-5 space-y-4">
                {[
                  {
                    label: "Total approved waste",
                    value: `${stats.totalWeight.toFixed(1)} kg`,
                  },
                  {
                    label: "Approved contributions",
                    value: stats.totalContributions,
                  },
                  {
                    label: "Contribution coins earned",
                    value: stats.lifetimeCoins,
                  },
                ].map(item => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between border-b pb-3"
                  >
                    <span className="text-sm opacity-70">
                      {item.label}
                    </span>

                    <b className="text-[#3A8D5D]">
                      {item.value}
                    </b>
                  </div>
                ))}
              </div>
            </Card>
          </div>
                {/* Green Challenges */}

{challengeError ? (
  <Card>
    <p className="text-sm text-red-600">
      {challengeError}
    </p>

    <button
      type="button"
      onClick={() => setRetryCount(count => count + 1)}
      className="mt-3 rounded-full bg-[#3A8D5D] px-5 py-2 text-sm text-white"
    >
      Try again
    </button>
  </Card>
) : challengeLoading || !greenData ? (
  <Skeleton className="h-64" />
) : (
  <GreenChallenges data={greenData} />
)}
          {/* Achievements */}
          <Card>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-xl font-bold">
                  <Trophy className="text-[#3A8D5D]" />
                  My achievements
                </h2>

                <p className="mt-1 text-sm opacity-60">
                  Unlock badges through your recycling journey.
                </p>
              </div>

              <span className="rounded-full bg-[#A8D5B5]/40 px-4 py-2 text-sm font-semibold">
              {greenData
  ? `${permanentUnlockedCount} of ${permanentAchievements.length} unlocked`
  : "Achievements unavailable"}
                        </span>
            </div>

            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            {greenData && permanentAchievements.map(badge => (                <div
                  key={badge.id}
                  className={`relative rounded-2xl border p-4 text-center transition-all ${
                    badge.unlocked
                      ? "border-[#A8D5B5] bg-[#F8FAF5] hover:-translate-y-1"
                      : "border-gray-100 bg-gray-50"
                  }`}
                >
                  <div className="absolute right-3 top-3">
                    {badge.unlocked ? (
                      <CheckCircle2
                        size={18}
                        className="text-[#3A8D5D]"
                      />
                    ) : (
                      <Lock size={16} className="text-gray-400" />
                    )}
                  </div>

                  <div
                    className={`mx-auto mb-3 grid h-16 w-16 place-items-center rounded-full text-4xl ${
                      badge.unlocked
                        ? "bg-[#A8D5B5]/50"
                        : "bg-gray-200 grayscale opacity-50"
                    }`}
                  >
                    {badge.icon}
                  </div>

                  <h3 className="font-semibold">
                    {badge.name}
                  </h3>

                  <p className="mt-2 text-xs opacity-60">
                    {badge.description}
                  </p>

                  <span
                    className={`mt-3 inline-block rounded-full px-3 py-1 text-xs ${
                      badge.unlocked
                        ? "bg-green-100 text-green-800"
                        : "bg-gray-200 text-gray-500"
                    }`}
                  >
                    {badge.unlocked ? "Unlocked" : "Locked"}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          {/* Level roadmap */}
          <Card>
            <h2 className="mb-5 text-xl font-bold">
              Your Green Level roadmap
            </h2>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              {LEVELS.map((level, index) => {
                const unlocked = stats.xp >= level.minXP;
                const current = stats.level.level === index + 1;

                return (
                  <div
                    key={level.name}
                    className={`rounded-2xl border p-4 text-center ${
                      current
                        ? "border-[#3A8D5D] bg-[#A8D5B5]/30"
                        : "border-gray-100 bg-[#F8FAF5]"
                    }`}
                  >
                    <div className={`text-4xl ${
                      unlocked ? "" : "grayscale opacity-40"
                    }`}>
                      {level.icon}
                    </div>

                    <p className="mt-3 text-xs opacity-60">
                      Level {index + 1}
                    </p>

                    <h3 className="mt-1 text-sm font-semibold">
                      {level.name}
                    </h3>

                    <p className="mt-2 text-xs">
                      {level.minXP.toLocaleString()} XP
                    </p>

                    <p className="mt-2 text-xs font-medium text-[#3A8D5D]">
                      {current
                        ? "Current level"
                        : unlocked
                        ? "Completed"
                        : "Locked"}
                    </p>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Marketplace call to action */}
          <Card className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold">
                Turn your impact into rewards
              </h2>

              <p className="mt-1 text-sm opacity-70">
                You have {balance(db, u.id)} Green Coins available.
              </p>
            </div>

            <Link
              href="/marketplace"
              className="flex items-center gap-2 rounded-full bg-[#3A8D5D] px-5 py-3 text-white"
            >
              Explore rewards
              <ArrowRight size={18} />
            </Link>
          </Card>

        </div>
      ) : null}
    </Shell>
  );
}
