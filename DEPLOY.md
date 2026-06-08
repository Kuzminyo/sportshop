# Production deploy — SPORTSHOP

Step-by-step guide for deploying to **Vercel** with **Neon Postgres**. Total time: ~15 minutes.

---

## Prerequisites

- GitHub account
- Vercel account (free) — sign up at [vercel.com](https://vercel.com)
- Google Cloud account (for OAuth) — already done if you set up local Google sign-in
- Optional: domain (not required, Vercel gives you `*.vercel.app`)

---

## Step 1 — Push to GitHub

```powershell
cd Y:\projects\sportshop
git init
git add .
git commit -m "SPORTSHOP: initial production-ready build"
gh repo create sportshop --private --source=. --push
```

(Or create repo via web at github.com/new and push manually.)

---

## Step 2 — Import to Vercel

1. Open [vercel.com/new](https://vercel.com/new)
2. **Import Git Repository** → pick your `sportshop` repo
3. Vercel auto-detects Next.js. **Don't deploy yet** — we need env vars first.
4. Expand **Environment Variables** section, leave empty for now (we'll set them after creating the DB)
5. Click **Deploy** — first deploy will fail (no DB). That's expected. Click **Continue**.

---

## Step 3 — Create Neon Postgres

1. In your project dashboard → **Storage** tab → **Create Database**
2. Pick **Neon** (Postgres) from the marketplace
3. Plan: **Free** (good for ~100k requests/mo)
4. Region: **Frankfurt** (closest to Ukraine)
5. Click **Create**

Vercel will auto-inject these env vars into your project:
- `DATABASE_URL` (pooled connection — what you want)
- `DATABASE_URL_UNPOOLED` (direct, for migrations)
- A few other Postgres helpers

---

## Step 4 — Push schema to Neon

From your local machine (you need this only once, or whenever schema changes):

```powershell
# Copy the pooled DATABASE_URL from Vercel → Storage → your DB → .env.local tab
# Set it temporarily:
$env:DATABASE_URL="postgres://user:pass@host-pooler.neon.tech/dbname?sslmode=require"

# Push schema
npx prisma db push

# Optional: seed demo products
npx tsx prisma/seed.ts
```

Verify in Neon UI → SQL Editor → `SELECT COUNT(*) FROM "Product";` → should return 1200 (if seeded).

---

## Step 5 — Set environment variables in Vercel

Go to **Settings → Environment Variables**. Add these (Production scope):

### Required

```
AUTH_SECRET=<generate via `npx auth secret`>
AUTH_URL=https://your-project.vercel.app
NEXT_PUBLIC_SITE_URL=https://your-project.vercel.app
```

### Google OAuth (already have from local dev, just add new redirect URI)

```
AUTH_GOOGLE_ID=<from Google Console>
AUTH_GOOGLE_SECRET=<from Google Console>
ADMIN_EMAILS=your-email@gmail.com
```

In Google Cloud Console → Credentials → your OAuth client → **+ Add URI** to **Authorized redirect URIs**:

```
https://your-project.vercel.app/api/auth/callback/google
```

(Keep `http://localhost:3000/...` too, so local dev keeps working.)

### WayForPay

```
WAYFORPAY_MERCHANT_ACCOUNT=<your real merchant ID, or test_merch_n1 for testing>
WAYFORPAY_MERCHANT_SECRET=<your real secret, or flk3409refn54t54t*FNJRET for testing>
WAYFORPAY_DOMAIN=your-project.vercel.app
```

**Important**: `WAYFORPAY_DOMAIN` must be the bare domain (no `https://`, no trailing slash). For production register at [wayforpay.com](https://wayforpay.com) and add your Vercel URL as the merchant domain.

### Resend (email)

```
RESEND_API_KEY=<from resend.com>
EMAIL_FROM=SPORTSHOP <hello@your-domain.com>
```

For sending from your own domain (recommended): in Resend dashboard add domain → set DNS records (SPF, DKIM) → wait for verification. Otherwise leave `EMAIL_FROM=SPORTSHOP <onboarding@resend.dev>` (only sends to your registered Resend email).

---

## Step 6 — Redeploy

After setting env vars:
1. Vercel → **Deployments** → top one → **Redeploy**
2. ✅ Tick "Use existing build cache" — faster
3. Wait ~2 minutes

Open your URL — site should load. Try:
- [ ] Browse `/catalog`
- [ ] Add to cart → `/cart`
- [ ] Sign in via Google → check `/account`
- [ ] If you're in `ADMIN_EMAILS` — click **ADMIN** pill in header → `/admin`
- [ ] Place a test order (COD) — should land on `/checkout/success` + email arrives

---

## Step 7 — WayForPay test card

Once the test merchant credentials are set, you can pay with WFP's test card:

```
Card:   4444 5555 6666 1111
Expiry: any future date (e.g. 12/29)
CVV:    any 3 digits
```

WayForPay's webhook needs a **public URL** to call back — which Vercel provides automatically. So unlike localhost (where you needed ngrok), here the webhook just works.

---

## Step 8 — Custom domain (optional)

1. Vercel → **Settings → Domains** → add your domain
2. Set DNS at your registrar (Vercel shows exact records)
3. After SSL is issued (~1 min) — update env vars:
   - `AUTH_URL=https://your-domain.com`
   - `NEXT_PUBLIC_SITE_URL=https://your-domain.com`
   - `WAYFORPAY_DOMAIN=your-domain.com`
4. Add the new domain to Google OAuth redirect URIs:
   ```
   https://your-domain.com/api/auth/callback/google
   ```
5. Update WayForPay merchant domain in your WFP cabinet
6. Redeploy

---

## Common issues

### "PrismaClientInitializationError: Can't reach database"
- Check `DATABASE_URL` is set in Vercel
- Use the **pooled** connection (host has `-pooler` in it)
- Verify Neon DB isn't suspended (free tier auto-sleeps after ~5 min inactivity, but should auto-wake)

### "OAuthCallbackError: redirect_uri_mismatch"
- The exact URL must be in Google Console → Credentials → Authorized redirect URIs
- Must match `AUTH_URL` + `/api/auth/callback/google` exactly (case-sensitive, no trailing slash)

### Google sign-in works but role stays CUSTOMER
- Your email must be in `ADMIN_EMAILS` BEFORE you sign in (and at signin time the trigger fires)
- If already signed in: sign out → sign in again (token gets regenerated)
- Or: open Neon SQL Editor → `UPDATE "User" SET role='ADMIN' WHERE email='your@email.com';` → sign out + sign in

### Emails not arriving
- Without paid Resend domain: emails only deliver to the address you registered at Resend
- Check Vercel logs → `[email] RESEND_API_KEY missing` means key isn't set
- For production: verify your domain in Resend → emails will deliver to anyone

### Webhook from WayForPay returns 400
- Production WFP only calls webhooks on **HTTPS** URLs — Vercel provides this automatically
- Check that `WAYFORPAY_MERCHANT_SECRET` matches the one in your WFP merchant cabinet

---

## Maintenance

- **Schema changes**: edit `prisma/schema.prisma` → locally run `npx prisma db push` against prod DATABASE_URL → commit + push → Vercel auto-deploys
- **Database access**: `npx prisma studio` against prod DATABASE_URL (use with care!)
- **Logs**: Vercel → Deployments → your deployment → **Functions** tab
- **Analytics**: Vercel Analytics tab (free for hobby projects)
