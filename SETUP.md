# GoGreen – database setup (Supabase + Prisma)
1. Create a Supabase project. Copy the pooled (6543) and direct (5432) connection strings.
2. `cp .env.example .env.local` and fill DATABASE_URL, DIRECT_URL, SESSION_SECRET. Prisma CLI reads `.env`, so also run: `cp .env.local .env`
3. `npm install` (runs `prisma generate`)
4. `npm run db:push` (creates tables in Supabase)
5. `npm run db:seed` (demo users, 5 partner businesses, rewards)
6. `npm run dev`

Existing database from the previous version? Re-run `npm run db:push` (adds Business.ownerId and Reward.active) and `npm run db:seed`.
Demo logins: citizen@gogreen.demo / citizen123, business@gogreen.demo / business123, admin@gogreen.demo / admin123
