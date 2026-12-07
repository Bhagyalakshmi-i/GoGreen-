"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { login, register, Role } from "@/lib/store";
import { Logo, Card } from "@/components/Shell";

const home: Record<Role, string> = {
  citizen: "/dashboard",
  admin: "/admin",
  business: "/business",
};

const DEMO: [Role, string, string][] = [
  ["citizen", "citizen@gogreen.demo", "citizen123"],
  ["business", "business@gogreen.demo", "business123"],
  ["admin", "admin@gogreen.demo", "admin123"],
];

export default function Login() {
  const r = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [submitting, setSubmitting] = useState(false);
  const [f, setF] = useState({
    name: "",
    email: "",
    password: "",
    role: "citizen" as Role,
  });
  const [err, setErr] = useState("");

  const go = async () => {
    if (submitting) return;
    setErr("");
    setSubmitting(true);
    try {
      const email = f.email.trim().toLowerCase();
      const u =
        mode === "in"
          ? await login(email, f.password)
          : await register(f.name.trim(), email, f.password, f.role);
      if (!u) {
        setErr(mode === "in" ? "Invalid credentials" : "Email already registered");
        return;
      }
      r.refresh();
r.push(home[u.role]);
} catch (error) {
  console.error("Authentication failed:", error);
  setErr("Something went wrong. Please try again.");
} finally {
  setSubmitting(false);
}
  };

  const inp = "w-full rounded-xl border p-3";

  return (
    <div className="grid min-h-screen place-items-center bg-[#F8FAF5] p-5 text-[#253B2C]">
      <Card className="w-full max-w-md space-y-3">
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-[#3A8D5D] transition-all hover:-translate-x-1 hover:text-[#253B2C]"
        >
          <ArrowLeft size={18} />
          Back to Home
        </Link>

        <Link href="/" className="block">
          <Logo />
        </Link>

        <h1 className="text-2xl font-bold">
          {mode === "in" ? "Welcome back" : "Create account"}
        </h1>

        {mode === "up" && (
          <>
            <input
              className={inp}
              placeholder="Name"
              value={f.name}
              onChange={(e) => setF({ ...f, name: e.target.value })}
            />
            <select
              className={inp}
              value={f.role}
              onChange={(e) => setF({ ...f, role: e.target.value as Role })}
            >
              <option value="citizen">Citizen</option>
              <option value="business">Business Partner</option>
            </select>
          </>
        )}

        <input
          className={inp}
          placeholder="Email"
          value={f.email}
          onChange={(e) => setF({ ...f, email: e.target.value })}
        />
        <input
          className={inp}
          type="password"
          placeholder="Password"
          value={f.password}
          onChange={(e) => setF({ ...f, password: e.target.value })}
        />

        {err && <p className="text-sm text-red-600">{err}</p>}

        <button
          type="button"
          disabled={submitting}
          onClick={go}
          className="w-full rounded-xl bg-[#3A8D5D] p-3 font-semibold text-white disabled:opacity-60"
        >
          {submitting
            ? mode === "in"
              ? "Logging in..."
              : "Registering..."
            : mode === "in"
            ? "Login"
            : "Register"}
        </button>

        <button
          type="button"
          onClick={() => {
            setErr("");
            setMode(mode === "in" ? "up" : "in");
          }}
          className="text-sm underline"
        >
          {mode === "in" ? "New here? Register" : "Have an account? Login"}
        </button>

        {process.env.NODE_ENV === "development" && (
  <div className="rounded-xl bg-[#F8FAF5] p-3 text-xs">
    <b>Demo logins (click to fill)</b>
    {DEMO.map(([ro, e, p]) => (
      <div key={ro}>
        <button
          type="button"
          className="underline"
          onClick={() =>
            setF({ ...f, email: e, password: p })
          }
        >
          {ro}
        </button>
        : {e} / {p}
      </div>
    ))}
  </div>
)}
      </Card>
    </div>
  );
}