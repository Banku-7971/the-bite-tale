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
8. **`supabase/admin-panel-v2.sql`** — ⚠️ **required** (traffic tracking + kitchen switch)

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

### ⚠️ `admin-panel-v2.sql` (run this before deploying the new code)

Adds the back office's data layer:

- **`page_views`** — first-party traffic log (no Google Analytics, no
  third-party cookies, no fingerprinting — just a random visitor id in a
  first-party cookie)
- **`track_page_view()`** — the write path. Anonymous, rate-limited to 300
  views per visitor per hour so the table can never be flooded
- **`admin_analytics()`** — one round trip for the whole dashboard
  (visitors, views, sessions, orders, revenue, AOV, conversion, 14-day
  series, traffic sources, top pages, device split, orders by hour, top
  dishes). Days are bucketed in **IST**, because "today's revenue" has to
  mean the kitchen's today
- **`accepting_orders` / `closed_note`** settings — the kitchen switch

## Back office

The admin panel lives at **`/admin67`** (not `/admin` — the old path is a
hard 404). It is invisible to outsiders by design:

| Defence | How |
| --- | --- |
| Unguessable URL | `/admin67` — `/admin` no longer exists at all |
| Redirect | Strangers hitting `/admin67/*` get a 307 to `/admin67/login` |
| Authorisation | `requireAdminPage()` → `notFound()` for logged-in non-admins, so the panel does not even admit it exists |
| RLS | Every table the panel reads is gated by `is_admin()` — the anon key cannot read a single row |
| Indexing | `robots: noindex` on every admin page + `Disallow: /admin67` in `robots.txt` |
| Brute force | Turnstile + per-IP/per-email rate limits on the admin login |

### What is in it

- **Kitchen command centre** — live visitors, 14-day traffic + revenue
  charts, conversion funnel, AOV, traffic sources, device split, top pages,
  orders by hour, top dishes, latest orders
- **Kitchen switch** — one tap in the sidebar (or the settings page) to
  pause/resume *all* orders. Enforced **server-side** in `placeOrder()`,
  so it cannot be bypassed from the browser. Customers see a closed banner,
  the cart's checkout button is replaced, and the checkout page refuses.
- **Per-dish availability** — a switch on every dish row, plus
  *Show all* / *Hide all* bulk buttons and live/hidden filters
- **Orders** — status transitions are validated (a cancelled order cannot
  jump straight to *delivered*), with a reason shown when a move is
  rejected

## Promoting an admin

```sql
insert into public.admin_users (user_id)
select id from auth.users where email = 'you@example.com'
on conflict do nothing;
```

Then sign in at **`/admin67/login`**.

## Security model

| Layer | Mechanism |
| --- | --- |
| Session | Supabase auth cookies (`secure`, `sameSite=lax`), refreshed in `src/proxy.ts` with `getClaims()` (local JWT verification, no network round trip) |
| Admin gate | `/admin67` → proxy redirect → `requireAdminPage()` layout guard → `is_admin()` RLS on every table |
| Orders | `place_order()` RPC — price/stock/flood-limit validated inside the transaction; no public insert policy |
| Reviews | RLS + a `BEFORE UPDATE` trigger that pins `is_approved`, `user_id`, `menu_item_id`, `created_at` for non-admins |
| Delivery pricing | Server-side geocode of the **written address** — client coordinates are never priced |
| Kitchen switch | `accepting_orders` read inside `placeOrder()` — the pause cannot be bypassed from the browser |
| Abuse | Turnstile (action- and hostname-bound), per-instance rate limits, plus a DB-backed 5-orders/phone/hour cap inside the RPC |
| Tracking | First-party `page_views` only — no third-party cookies, no fingerprinting; admin-read RLS |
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
