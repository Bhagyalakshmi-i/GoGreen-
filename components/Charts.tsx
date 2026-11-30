"use client";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts"; import { Sub } from "@/lib/types";
const COLORS = ["#3A8D5D", "#A8D5B5", "#253B2C", "#6DB58A", "#D9C27A", "#7FA6C9", "#B0B0B0"];
export function SimpleBar({ data }: { data: { name: string; value: number }[] }) {
  return <div className="h-56"><ResponsiveContainer><BarChart data={data}><XAxis dataKey="name" fontSize={12} /><YAxis allowDecimals={false} fontSize={12} /><Tooltip /><Bar dataKey="value" fill="#3A8D5D" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div>;
}
export function MonthlyChart({ subs }: { subs: Sub[] }) {
  const data = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (5 - i)); const k = d.getFullYear() + "-" + d.getMonth();
    return { name: d.toLocaleString("en", { month: "short" }), value: +subs.filter(s => s.status !== "Rejected" && (() => { const x = new Date(s.createdAt); return x.getFullYear() + "-" + x.getMonth() === k; })()).reduce((a, s) => a + s.weight, 0).toFixed(1) }; });
  return <SimpleBar data={data} />;
}
export function CategoryPie({ subs }: { subs: Sub[] }) {
  const m: Record<string, number> = {}; subs.filter(s => s.status !== "Rejected").forEach(s => (m[s.category] = (m[s.category] || 0) + s.weight));
  const data = Object.entries(m).map(([name, value]) => ({ name, value }));
  if (!data.length) return <p className="py-16 text-center text-sm opacity-60">No data yet</p>;
  return <div className="h-56"><ResponsiveContainer><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80}>{data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div>;
}
