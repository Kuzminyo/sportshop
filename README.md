# SPORTSHOP

Sports e-commerce store built with Next.js 16, Prisma 7, Tailwind v4, Framer Motion, Auth.js v5 (Google OAuth), and WayForPay payments. Bilingual UI (Ukrainian / English).

## Stack

- **Next.js 16** (App Router, React 19)
- **TypeScript** + Tailwind CSS v4
- **Prisma 7** + Postgres (Prisma Postgres for dev, Neon for prod)
- **Auth.js v5** with Google OAuth + Prisma adapter
- **next-intl** — locales: `uk` (default, no prefix) + `en` (`/en`)
- **Zustand** — persistent cart & wishlist
- **Framer Motion** + **Lenis** smooth scroll
- **WayForPay** — payment gateway (cards of all UA banks, Apple Pay, Google Pay)
- **Resend** — transactional email
- **Zod** — input validation

## Features

- Catalog with filters, search, sort, pagination
- Product detail with size/color variants and per-variant stock
- Persistent cart + wishlist (localStorage)
- 3-step checkout wizard (contact → delivery → payment)
- WayForPay integration (signed HMAC payments + webhook verification)
- Google sign-in + customer account with order history
- Admin panel: dashboard, orders (with status updates), products, users
- Email notifications: order confirmation + status updates
- Reviews & ratings with star histogram
- Smooth scroll fix + i18n + dark sport theme with volt-green accent

## Local development

```bash
# 1. Install
npm install

# 2. Start local Postgres (separate terminal — must stay running)
npx prisma dev --name sportshop

# 3. Copy env template
cp .env.example .env
# Edit .env — at minimum DATABASE_URL + AUTH_SECRET
# Generate AUTH_SECRET:  npx auth secret

# 4. Push schema to DB + seed demo data
npm run db:push
npm run db:seed

# 5. Run dev server
npm run dev
```

Open http://localhost:3000.

### Optional setup

- **Google OAuth**: register at [Google Cloud Console](https://console.cloud.google.com/apis/credentials), redirect URI `http://localhost:3000/api/auth/callback/google`.
- **Email**: get key at [resend.com](https://resend.com) (free 3000/mo).
- **Admin access**: add your email to `ADMIN_EMAILS`, then sign in via Google.

## Deploy to production (Vercel + Neon)

See [DEPLOY.md](./DEPLOY.md) for the full step-by-step guide.

Short version:
1. Push repo to GitHub
2. Import to Vercel → add Neon Postgres from marketplace
3. Set env vars (AUTH_SECRET, AUTH_URL, AUTH_GOOGLE_*, WAYFORPAY_*, RESEND_API_KEY, ADMIN_EMAILS)
4. Update Google OAuth redirect URI + WayForPay domain to production URL
5. Run `npx prisma db push` against Neon (one-time, from your machine)
6. Optional: seed prod with `tsx prisma/seed.ts`

## Scripts

- `npm run dev` — dev server
- `npm run build` — production build
- `npm start` — start production server
- `npm run db:dev` — start local Prisma Postgres
- `npm run db:push` — sync schema to DB (no migrations)
- `npm run db:seed` — seed demo products (1200 products / 13410 variants)
- `npm run db:reset` — wipe + re-seed
- `npm run db:studio` — Prisma Studio GUI
