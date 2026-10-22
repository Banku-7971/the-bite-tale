# The Bite Tale

Kolkata cloud kitchen — Next.js 16 (App Router, Cache Components) + Supabase (Auth, Postgres, Storage, RLS).

## Stack

- **Next.js 16.4** — App Router, `cacheComponents`, PPR, Turbopack
- **React 19.3**, TypeScript, Tailwind CSS v4
- **Supabase** — Auth (email + OTP), Postgres with Row Level Security, Storage
- **Cloudflare Turnstile** — captcha on login, admin login and checkout
- **OpenStreetMap Nominatim** — server-side address → distance for delivery pricing

## Local setup

```bash
npm install
cp .env.example .env.local   # fill in the values below
npm run dev
```

### Environment variables

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | Supabase anon key (ships to the browser — **never** put the service-role key here) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | public | Cloudflare Turnstile site key |
| `TURNSTILE_SECRET_KEY` | server | Cloudflare Turnstile secret key |
| `NEXT_PUBLIC_SITE_URL` | public | Canonical production domain (sitemap, Open Graph, captcha hostname check) |
| `CAPTCHA_ALLOWED_HOSTNAMES` | server | Optional comma-separated extra hostnames the captcha may be solved on |

## Database setup

Run these in **Supabase → SQL Editor**, in order:

1. `supabase/schema.sql` — tables + RLS
2. `supabase/admin.sql` — admin registry, `is_admin()`, storage policies
3. `supabase/reviews.sql` — customer reviews
4. `supabase/admin-update-2.sql` — menu fixes, photo bucket
5. `supabase/delivery.sql`, `supabase/orders-user.sql`, `supabase/settings.sql`
6. `supabase/real-menu.sql` — the live menu
7. **`supabase/security-hardening.sql`** — ⚠️ **required**

### ⚠️ `security-hardening.sql` (run this before deploying the new code)

The older `anon insert orders` / `anon insert order items` policies used
`with check (true)`. The Supabase **anon key ships in the browser bundle**, so
anyone could `POST` straight to `/rest/v1/orders` and bypass the login check,
the captcha, every rate limit and the server-side price lookup.

This migration removes those policies and moves order creation into two
`SECURITY DEFINER` functions that re-validate everything atomically:

- `place_order(...)` — customer checkout (requires a signed-in user)
- `place_manual_order(...)` — staff-entered orders (requires an admin)

It also pins the moderation columns on `reviews`, restricts
`recent_order_count()` to the app role, and adds the admin policies for
editing/removing categories.

> Run the SQL **first**, then deploy. If you deploy first, checkout reports
> *"Checkout is unavailable — the database needs the latest update."*

## Promoting an admin

```sql
insert into public.admin_users (user_id)
select id from auth.users where email = 'you@example.com'
on conflict do nothing;
```

## Security model

| Layer | Mechanism |
| --- | --- |
| Session | Supabase auth cookies (`secure`, `sameSite=lax`), refreshed in `src/proxy.ts` with `getClaims()` (local JWT verification, no network round trip) |
| Admin gate | proxy redirect → `requireAdminPage()` layout guard → `is_admin()` RLS on every table |
| Orders | `place_order()` RPC — price/stock/flood-limit validated inside the transaction; no public insert policy |
| Reviews | RLS + a `BEFORE UPDATE` trigger that pins `is_approved`, `user_id`, `menu_item_id`, `created_at` for non-admins |
| Delivery pricing | Server-side geocode of the **written address** — client coordinates are never priced |
| Abuse | Turnstile (action- and hostname-bound), per-instance rate limits, plus a DB-backed 5-orders/phone/hour cap inside the RPC |
| Headers | CSP, HSTS, `nosniff`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` |

### CSP and nonces

`next.config.ts` ships a static CSP **without** nonces on purpose: nonces force
every page to be dynamically rendered, which would throw away this app's static
prerendering and PPR. `'unsafe-inline'` is therefore still allowed for scripts
(the Next.js RSC bootstrap needs it). The app never renders user input as HTML.

If you later drop the browser Supabase client, also set `httpOnly: true` in
`src/lib/supabase/cookies.ts` — the cookie is currently JS-readable because
the browser client has to refresh it.

## Commands

```bash
npm run dev      # dev server
npm run build    # production build
npm run start    # serve the production build
npm run lint     # eslint
npx tsc --noEmit # typecheck
```
