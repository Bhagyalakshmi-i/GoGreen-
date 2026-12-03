import "dotenv/config";
import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const connectionString = process.env.DIRECT_URL;

if (!connectionString) {
  throw new Error("DIRECT_URL is not configured");
}

const adapter = new PrismaPg({ connectionString });

const p = new PrismaClient({ adapter });
async function main() {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.ALLOW_DEMO_SEED !== "true"
  ) {
    throw new Error("Demo seeding is disabled");
  }
  const ids: Record<string, string> = {};
  for (const [name, email, pw, role] of [["Asha Citizen","citizen@gogreen.demo","citizen123","citizen"],["GreenMart Owner","business@gogreen.demo","business123","business"],["Admin","admin@gogreen.demo","admin123","admin"]] as const)
    ids[role] = (await p.user.upsert({ where: { email }, update: {}, create: { name, email, role, passwordHash: await bcrypt.hash(pw, 10) } })).id;
  if (await p.business.count()) return;
  const data: [string, string, [string, number][]][] = [["GreenMart","Grocery",[["₹50 discount",100]]],["EcoCafe","Cafe",[["10% discount",80]]],["Nature Store","Lifestyle",[["Free reusable bag",50]]],["Earth Essentials","Home",[["₹100 discount",200]]],["EcoLiving","Home",[["Eco products discount",150]]]];
  for (const [name, category, rs] of data) await p.business.create({ data: { name, category, ownerId: name === "GreenMart" ? ids.business : null, location: "Demo City", description: "Demo partner (fictional)", rewards: { create: rs.map(([title, coinCost]) => ({ title, coinCost, description: "Redeemable in store with voucher", availableQuantity: 50 })) } } });
}
main().finally(() => p.$disconnect());
