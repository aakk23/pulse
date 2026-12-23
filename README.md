# Pulse

A fast, scalable, text-only microblogging platform MVP built to run at **\$0/month** on serverless free tiers.

## Stack

- **Web App / PWA & REST API:** Next.js App Router (TypeScript, Tailwind CSS)
- **Database & Auth:** Supabase Free Tier (Postgres, Auth, RLS, 50K free MAUs, 500 MB DB)
- **Caching, Rate Limits & Trending:** Upstash Redis Free Tier (optional — degrades gracefully to Postgres if unset)
- **Future Media Hook:** `post_media` table ready for Phase 2 Cloudflare R2 image/video uploads

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env.local
   ```
   Fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `CRON_SECRET`. Upstash Redis variables are optional.

3. **Run database migrations in Supabase SQL Editor (in order):**
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rpc_and_rls.sql`
   - *(Optional dev data)* `supabase/seed.sql`

4. **Start dev server:**
   ```bash
   npm run dev
   ```

## Scripts

```bash
npm run typecheck   # TypeScript check
npm run lint        # ESLint
npm test            # Vitest unit tests
npm run build       # Production build
```

## API Overview (`/api/v1/*`)

All authenticated routes accept **both** Supabase SSR cookies (Web/PWA) and `Authorization: Bearer <access_token>` (future mobile apps).

- `GET /api/v1/feeds/for-you` — Personalized ranked feed with Redis snapshot cursors
- `GET /api/v1/feeds/following` — Chronological keyset-paginated feed
- `GET /api/v1/trending` — Trending hashtags & posts (`s-maxage=60` cached)
- `POST /api/v1/posts` — Create post / reply / quote (max 280 chars)
- `GET /api/v1/posts/:id` | `DELETE /api/v1/posts/:id`
- `POST /api/v1/posts/:id/like` | `/repost` | `/bookmark`
- `GET /api/v1/bookmarks`
- `GET /api/v1/users/:handle` | `/posts` | `/followers` | `/following` | `POST /follow`
- `GET /api/v1/users/me` | `PATCH /api/v1/users/me`
- `GET /api/v1/hashtags/:tag`
- `GET /api/v1/search?q=&type=posts|users`
- `POST /api/v1/internal/trending-recompute` (Bearer `CRON_SECRET`)

## Deploy to Cloudflare Workers (\$0/mo Free Tier, Commercial-Friendly)

1. **Test the Cloudflare bundle locally:**
   ```bash
   npm run cf:build
   ```
2. **Authenticate Wrangler (once) & deploy:**
   ```bash
   npx wrangler login
   npm run cf:deploy
   ```
3. **Add runtime secrets on Cloudflare Workers** (repeat for each server secret):
   ```bash
   npx wrangler secret put NEXT_PUBLIC_SUPABASE_URL
   npx wrangler secret put NEXT_PUBLIC_SUPABASE_ANON_KEY
   npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
   npx wrangler secret put UPSTASH_REDIS_REST_URL
   npx wrangler secret put UPSTASH_REDIS_REST_TOKEN
   npx wrangler secret put CRON_SECRET
   ```
   *(Note: `NEXT_PUBLIC_*` vars are also baked at build time if present in `.env.local` or CI env.)*
4. **Update OAuth & Cron:**
   - Add `https://<your-worker-url>/auth/callback` under **Supabase → Authentication → URL Configuration → Redirect URLs**.
   - Set `PULSE_APP_URL` and `CRON_SECRET` in **GitHub → Settings → Secrets and variables → Actions** so `.github/workflows/trending-cron.yml` refreshes trends every 30 minutes and keeps Supabase active.

