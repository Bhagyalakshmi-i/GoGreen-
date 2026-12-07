
"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";

import {
  Upload,
  ScanSearch,
  BadgeCheck,
  Coins,
  Gift,
  Quote,
  Recycle,
} from "lucide-react";

import { Logo } from "@/components/Shell";
import { CAT_ICON } from "@/components/ui";

// 3D hero animation
const Hero3D = dynamic(
  () => import("@/components/Hero3D"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[350px] items-center justify-center text-[#3A8D5D]">
        Loading 3D experience...
      </div>
    ),
  }
);

// Scroll animation
const fade = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.5 },
};

// How it works
const STEPS: [any, string, string][] = [
  [
    Upload,
    "Upload",
    "Photo of your segregated waste",
  ],
  [
    ScanSearch,
    "AI check",
    "GoGreen AI suggests the waste category",
  ],
  [
    BadgeCheck,
    "Approval",
    "Admin confirms the contribution",
  ],
  [
    Coins,
    "Earn coins",
    "Green Coins credited to your wallet",
  ],
  [
    Gift,
    "Redeem",
    "Use coins at local partners",
  ],
];

// Waste categories
const CATS = [
  "Plastic",
  "Paper",
  "Metal",
  "Glass",
  "Organic",
  "E-waste",
  "General",
];

// Featured partners
const PARTNERS = [
  "GreenMart",
  "EcoCafe",
  "Nature Store",
  "Earth Essentials",
  "EcoLiving",
];

// Frequently asked questions
const FAQ: [string, string][] = [
  [
    "How do I earn Green Coins?",
    "Upload photos of segregated waste with its weight. Once approved, coins are credited by category rate per kg.",
  ],
  [
    "Who accepts Green Coins?",
    "Participating local businesses. All partners shown here are fictional demo partners.",
  ],
  [
    "Is the AI check real?",
    "Yes. GoGreen uses a trained MobileNetV2 deep learning model to classify waste images into seven categories. The model provides a predicted category and confidence score. All contributions require admin approval before Green Coins are awarded.",
  ],
  [
    "What happens if the AI prediction is incorrect?",
    "The AI prediction is a suggestion. If the predicted category differs from your selected category or the confidence is low, an admin will manually review your contribution.",
  ],
  [
    "Can AI verify the weight of my waste?",
    "No. The AI model identifies the waste category from an image. The weight is entered by the citizen and must be verified during the approval process.",
  ],
  [
    "Can I get coins twice for one upload?",
    "No. Each approved submission is credited exactly once.",
  ],
];

// Sample testimonials
const TEST: [string, string][] = [
  [
    "Asha, Citizen",
    "Sorting waste finally feels rewarding.",
  ],
  [
    "Ravi, Shop Owner",
    "New customers walk in with vouchers every week.",
  ],
  [
    "Meera, Student",
    "My hostel recycles twice as much now.",
  ],
];

export default function Home() {
  return (
    <div className="bg-[#F8FAF5] text-[#253B2C]">

      {/* Navigation bar */}
      <nav className="sticky top-0 z-40 border-b bg-[#F8FAF5]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between p-4">

          <Logo />

          <div className="hidden gap-6 text-sm md:flex">
            {[
              ["#home", "Home"],
              ["#how", "How It Works"],
              ["#impact", "Impact"],
              ["#partners", "Marketplace"],
            ].map(([h, l]) => (
              <a
                key={h}
                href={h}
                className="hover:text-[#3A8D5D]"
              >
                {l}
              </a>
            ))}
          </div>

          <Link
            href="/login"
            className="rounded-full bg-[#3A8D5D] px-5 py-2 text-sm text-white"
          >
            Login
          </Link>

        </div>
      </nav>

      {/* Hero section */}
      <section
        id="home"
        className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-20 md:grid-cols-2"
      >
        <motion.div {...fade}>

          <h1 className="text-5xl font-extrabold leading-tight">
            Turn Your Waste Into a Greener Future.
          </h1>

          <p className="mt-5 text-lg opacity-80">
            Upload segregated household waste, get it
            classified by GoGreen AI, earn Green Coins
            after approval and spend them at local
            businesses in your neighbourhood.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">

            <Link
              href="/login"
              className="rounded-full bg-[#3A8D5D] px-6 py-3 text-white transition hover:opacity-90"
            >
              Start Recycling
            </Link>

            <Link
              href="/login"
              className="rounded-full bg-[#A8D5B5] px-6 py-3 transition hover:opacity-90"
            >
              Explore Rewards
            </Link>

          </div>

        </motion.div>

        {/* Existing 3D animation */}
        <motion.div
          {...fade}
          className="relative w-full"
        >
          <Hero3D />
        </motion.div>

      </section>

      {/* Environmental impact section */}
      <section
        id="impact"
        className="mx-auto max-w-6xl px-6 py-12"
      >
        <motion.div
          {...fade}
          className="grid grid-cols-2 gap-4 md:grid-cols-4"
        >
          {[
            ["12,500+", "kg waste target / month"],
            ["3,200", "citizen goal"],
            ["40+", "partner shops goal"],
            ["18 t", "CO₂ avoided goal"],
          ].map(([v, l]) => (
            <div
              key={l}
              className="rounded-2xl bg-white p-5 shadow-sm"
            >
              <div className="text-3xl font-bold text-[#3A8D5D]">
                {v}
              </div>

              <div className="text-sm opacity-70">
                {l}
              </div>
            </div>
          ))}
        </motion.div>

        <p className="mt-2 text-xs opacity-60">
          Illustrative pilot targets, not measured results.
        </p>
      </section>

      {/* How it works section */}
      <section
        id="how"
        className="mx-auto max-w-6xl px-6 py-16"
      >
        <h2 className="mb-8 text-3xl font-bold">
          How it works
        </h2>

        <div className="grid gap-4 md:grid-cols-5">

          {STEPS.map(([I, t, d], i) => (
            <motion.div
              key={t}
              {...fade}
              transition={{ delay: i * 0.08 }}
              className="rounded-2xl bg-white p-5 shadow-sm transition hover:-translate-y-1"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#A8D5B5]">
                <I size={20} />
              </span>

              <div className="mt-3 font-semibold">
                {i + 1}. {t}
              </div>

              <p className="text-sm opacity-70">
                {d}
              </p>
            </motion.div>
          ))}

        </div>
      </section>

      {/* Waste categories section */}
      <section className="mx-auto max-w-6xl px-6 py-12">

        <h2 className="mb-6 text-3xl font-bold">
          Waste categories
        </h2>

        <div className="flex flex-wrap gap-3">

          {CATS.map(c => {
            const I = CAT_ICON[c];

            return (
              <div
                key={c}
                className="flex items-center gap-2 rounded-full bg-white px-5 py-3 shadow-sm"
              >
                <I
                  size={18}
                  className="text-[#3A8D5D]"
                />

                {c}
              </div>
            );
          })}

        </div>
      </section>

      {/* Featured partners section */}
      <section
        id="partners"
        className="mx-auto max-w-6xl px-6 py-12"
      >
        <h2 className="mb-6 text-3xl font-bold">
          Featured local partners{" "}
          <small className="text-sm font-normal opacity-60">
            (fictional demo)
          </small>
        </h2>

        <div className="grid gap-4 md:grid-cols-5">

          {PARTNERS.map(p => (
            <Link
              href="/login"
              key={p}
              className="rounded-2xl bg-white p-5 text-center shadow-sm transition hover:-translate-y-1"
            >
              {p}
            </Link>
          ))}

        </div>
      </section>

      {/* Community section */}
      <section className="mx-auto max-w-6xl px-6 py-12">

        <motion.div
          {...fade}
          className="flex items-center gap-6 rounded-3xl bg-[#3A8D5D] p-8 text-white md:p-12"
        >
          <Recycle
            size={56}
            className="shrink-0"
          />

          <div>
            <h2 className="text-3xl font-bold">
              A community that recycles together
            </h2>

            <p className="mt-2 opacity-90">
              Neighbourhoods, hostels and shops working
              toward cleaner streets, rewarded by their
              own community.
            </p>
          </div>

        </motion.div>

      </section>

      {/* Testimonials section */}
      <section className="mx-auto max-w-6xl px-6 py-12">

        <h2 className="mb-6 text-3xl font-bold">
          What people say{" "}
          <small className="text-sm font-normal opacity-60">
            (sample testimonials)
          </small>
        </h2>

        <div className="grid gap-4 md:grid-cols-3">

          {TEST.map(([n, t]) => (
            <div
              key={n}
              className="rounded-2xl bg-white p-5 shadow-sm"
            >
              <Quote
                size={20}
                className="text-[#A8D5B5]"
              />

              <p className="my-2">
                {t}
              </p>

              <b className="text-sm">
                {n}
              </b>
            </div>
          ))}

        </div>
      </section>

      {/* Frequently asked questions */}
      <section className="mx-auto max-w-3xl px-6 py-12">

        <h2 className="mb-6 text-3xl font-bold">
          FAQ
        </h2>

        {FAQ.map(([q, a]) => (
          <details
            key={q}
            className="mb-2 rounded-2xl bg-white p-4 shadow-sm"
          >
            <summary className="cursor-pointer font-medium">
              {q}
            </summary>

            <p className="mt-2 text-sm opacity-80">
              {a}
            </p>
          </details>
        ))}

      </section>

      {/* Footer */}
      <footer className="mt-10 border-t bg-white py-8">

        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 text-sm">

          <Logo />

          <span>
            © {new Date().getFullYear()} GoGreen · College project demo
          </span>

          <Link
            href="/login"
            className="underline"
          >
            Login
          </Link>

        </div>

      </footer>

    </div>
  );
}
