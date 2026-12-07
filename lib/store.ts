"use client";
import { useEffect, useState } from "react";
import { DB, Cat, Sub, Role } from "./types";
export * from "./types";
// Client data layer: same function names as the localStorage version, now backed by /api route handlers (Prisma + Supabase Postgres).
let cache: DB | null = null;
async function api(path: string, method = "GET", body?: unknown) {
  const r = await fetch(path, { method, cache: "no-store", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({})); return { ok: r.ok, ...j } as any;
}

export async function refresh() {
  try {
    const response = await fetch("/api/db", {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(
        `Database request failed: ${response.status}`
      );
    }

    const data = await response.json();

    cache = data;

    window.dispatchEvent(new Event("gg-db"));

  } catch (error) {
    console.error("Failed to refresh database:", error);
  }
}

export function useDB(): DB | null {
  const [db, set] = useState<DB | null>(cache ? { ...cache } : null);
  useEffect(() => { const f = () => cache && set({ ...cache }); window.addEventListener("gg-db", f); refresh(); return () => window.removeEventListener("gg-db", f); }, []);
  return db;
}
export const me = (db: DB) => db.users.find(u => u.id === db.session) || null;
export const balance = (db: DB, id: string) => db.txs.filter(t => t.userId === id).reduce((a, t) => a + (t.type === "earned" ? t.amount : -t.amount), 0);
export async function login(email: string, password: string) { const r = await api("/api/auth", "POST", { action: "login", email, password }); if (!r.ok) return null; await refresh(); return r.user as { id: string; role: Role }; }
export async function register(name: string, email: string, password: string, role: Role) { const r = await api("/api/auth", "POST", { action: "register", name, email, password, role }); if (!r.ok) return null; await refresh(); return r.user as { id: string; role: Role }; }
export async function logout() { await api("/api/auth", "POST", { action: "logout" }); await refresh(); }
export async function submitWaste(
  _userId: string,
  image: string,
  category: Cat,
  weight: number,
  note: string
): Promise<Sub> {
  const r = await api("/api/submissions", "POST", {
    image,
    category,
    weight,
    note,
  });

  if (!r.ok || !r.sub) {
    throw new Error(
      r.error || "Unable to submit waste. Please try again."
    );
  }

  await refresh();

  return r.sub as Sub;
}
export async function review(id: string, approve: boolean) { await api(`/api/submissions/${id}`, "PATCH", { approve }); await refresh(); }
export async function redeem(_userId: string, rewardId: string): Promise<string | null> { const r = await api("/api/redeem", "POST", { rewardId }); await refresh(); return r.ok ? r.code : null; }

export async function manage(action: string, data: Record<string, unknown> = {}): Promise<{ ok: boolean; error?: string }> { const r = await api("/api/manage", "POST", { action, ...data }); await refresh(); return { ok: r.ok, error: r.error }; }
