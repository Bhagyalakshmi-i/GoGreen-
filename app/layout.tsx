import "./globals.css"; import type { Metadata } from "next"; import { Providers } from "@/components/ui";
export const metadata: Metadata = { title: "GoGreen – Smart Waste Segregation and Reward System", description: "Upload segregated waste, earn Green Coins, redeem at local businesses." };
export default function RootLayout({ children }: { children: React.ReactNode }) { return <html lang="en" data-scroll-behavior="smooth"><body><Providers>{children}</Providers></body></html>; }
