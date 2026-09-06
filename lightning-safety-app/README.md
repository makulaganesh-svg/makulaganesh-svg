# Meghdoot — Lightning & Thunderstorm Safety

Meghdoot ("cloud messenger") is an original, India-focused lightning and thunderstorm
safety web/PWA application. It is **not** affiliated with, endorsed by, or a copy of
IITM's DAMINI app — the name, branding, UI, and code here are original, and the app
does not use DAMINI's proprietary data, APIs, or source code.

It is built to plug into **official, authorized weather data sources** (primarily the
India Meteorological Department, IMD) through a pluggable provider layer. Because this
repository ships without real IMD/IITM credentials (which require a direct, authorized
agreement with those bodies), **it runs by default against a clearly labeled synthetic
"demo" data provider** so the full product — location handling, risk engine, alerting,
map, safety center, multilingual UI, admin dashboard — is genuinely runnable and
testable end-to-end today. See [Known limitations](#known-limitations) below before
considering this production-ready for real safety use.

## Architecture

```
Browser / PWA (React + Vite)
        │  HTTPS (JSON REST)
        ▼
Backend API (Node.js + Express + TypeScript)
        │
        ├── Location handling (per-request, no silent tracking)
        ├── Risk Engine (distance/bearing + official severity, never distance-only)
        ├── Alert Engine (dedupe, escalation, expiration, test-mode)
        ├── Data Provider abstraction ──► DemoProvider (default, synthetic, labeled)
        │                             └► ImdCapProvider (real CAP/XML+JSON adapter,
        │                                 requires operator-supplied credentials)
        ├── SQLite (better-sqlite3): users, settings, family, alerts, audit log
        └── Circuit breaker + TTL cache + retry/backoff around the upstream call
```

- **Backend**: `backend/` — Node.js, Express, TypeScript, SQLite (`better-sqlite3`), JWT auth, Zod validation, Winston logging, `web-push` for Web Push.
- **Frontend**: `frontend/` — React + TypeScript + Vite, Tailwind CSS v4, `react-leaflet`/Leaflet for the map, `react-i18next` for 11 languages, installable as a PWA (`vite-plugin-pwa`).

## Setup

### Prerequisites
- Node.js 20+
- npm

### Backend

```bash
cd backend
npm install
cp .env.example .env
# edit .env: set JWT_SECRET, ADMIN_BOOTSTRAP_EMAIL/PASSWORD at minimum
npm run dev        # ts-node/tsx dev server on PORT (default 4000)
# or: npm run build && npm start
```

On first boot the backend seeds an admin user from `ADMIN_BOOTSTRAP_EMAIL` /
`ADMIN_BOOTSTRAP_PASSWORD` and creates a local SQLite file at `DATABASE_FILE`
(default `./data/meghdoot.db`).

### Frontend

```bash
cd frontend
npm install
npm run dev         # http://localhost:5173, proxies /api to the backend
# or: npm run build && npm run preview
```

The Vite dev server proxies `/api/*` to `VITE_BACKEND_URL` (default
`http://localhost:4000`) — see `vite.config.ts`.

## Environment variables

All configuration and secrets are environment variables — **never hard-coded, and
never placed in frontend code.** See `backend/.env.example` for the full, commented
list. Highlights:

| Variable | Purpose |
|---|---|
| `JWT_SECRET` | Signing secret for auth tokens. Must be a strong random value in production. |
| `DATABASE_FILE` | Path to the SQLite database file. |
| `DATA_PROVIDER` | `demo` (default, synthetic/offline) or `imd` (real IMD CAP/nowcast adapter). |
| `IMD_API_BASE_URL` / `IMD_API_KEY` / `IMD_CAP_FEED_URL` | Real IMD credentials — **not shipped**, operator-supplied only. |
| `IMD_ATTRIBUTION_TEXT` | Attribution string shown in the UI, per IMD's API guidance on required attribution. |
| `IITM_LIGHTNING_API_BASE_URL` / `IITM_LIGHTNING_API_KEY` | For authorized IITM lightning-location data, if/when available. |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT` | Web Push keys (`npx web-push generate-vapid-keys`). |
| `RISK_RADIUS_NEARBY_KM` / `_MODERATE_KM` / `_FAR_KM` | Configurable proximity thresholds — **not hard-coded to any specific product's values**; tune to what your configured data source actually supports. |
| `STALE_AFTER_MINUTES` / `CRITICAL_STALE_AFTER_MINUTES` | Staleness thresholds for the "data may be outdated" / "data unavailable" UI states. |
| `PROVIDER_CACHE_TTL_SECONDS`, `PROVIDER_TIMEOUT_MS`, `PROVIDER_MAX_RETRIES`, `CIRCUIT_BREAKER_*` | Resilience tuning so the app never hammers an official upstream API during a severe-weather event. |
| `RATE_LIMIT_WINDOW_MS` / `RATE_LIMIT_MAX_REQUESTS` | API rate limiting. |

## API configuration (IMD / IITM)

`DATA_PROVIDER=demo` (the default) uses `backend/src/providers/DemoProvider.ts`: a
fully deterministic, offline, synthetic data generator. Every warning it produces is
tagged `isDemoData: true` and carries the source string `"DEMO DATA (not an official
warning)"` end-to-end (API, UI banners, map layer, AI assistant, admin dashboard) so it
can never be mistaken for a real warning.

`DATA_PROVIDER=imd` switches to `backend/src/providers/ImdCapProvider.ts`, a real
integration point that:
- fetches from `IMD_CAP_FEED_URL` or `IMD_API_BASE_URL`,
- parses OASIS CAP 1.2 XML (via `fast-xml-parser`) or a JSON alerts payload,
- normalizes it into the app's internal warning shape,
- applies timeouts, retries with backoff, and a circuit breaker,
- surfaces `IMD_ATTRIBUTION_TEXT` in every response.

This adapter requires **real, authorized credentials** you obtain directly from IMD
(and, per IMD's published API guidance, may require IP-whitelisting this server's
egress address). This repository does not include, guess, or fabricate such
credentials — without them, `DATA_PROVIDER=imd` will surface a clearly-labeled "live
official weather data is temporarily unavailable" state rather than fabricate a
warning. Field mapping in `ImdCapProvider` may need adjustment once you have the exact
schema for the specific IMD/SACHET product you're authorized to use — it's written as a
real, working starting point, not a mock.

Authorized IITM lightning-location data (point-strike data) is a separate, optional
integration (`IITM_LIGHTNING_API_*`), left unimplemented pending real access — the
provider interface (`ProviderFetchResult.lightningActivity`) already has a place for it.

## Database setup

Backend state (users, settings, family members, alert log, audit log, provider health)
is stored in SQLite via `better-sqlite3` — no separate database server to run. The file
is created automatically at `DATABASE_FILE` on first start; schema migrations run
automatically (see `backend/src/db/index.ts`).

For larger deployments, replace the `db/repo.ts` implementations with a Postgres/MySQL
client behind the same function signatures — the rest of the app is unaware of the
storage engine.

## Notification setup

- **In-app / browser**: works out of the box (Web Notifications API, Web Audio beep,
  `navigator.vibrate`), gated on the user granting notification permission.
- **Web Push** (works even when the tab is closed): set `VAPID_PUBLIC_KEY` /
  `VAPID_PRIVATE_KEY` (generate with `npx web-push generate-vapid-keys`) and subscribe
  from the frontend via the service worker + `/api/push/subscribe`. Without VAPID keys
  configured, push is disabled and the backend logs a warning — in-app alerts still
  work.
- **Test Mode**: `POST /api/alerts/test` (admin-only) simulates GREEN/YELLOW/ORANGE/RED
  alerts. Every simulated alert is hard-tagged `isTest: true` and titled `"TEST ALERT -
  <severity>"` so it can never be confused with a production warning, and is never
  mixed into the same feed as real alerts.

## Location permissions

The frontend requests location once on load (works no matter which page/route the user
lands on first — including a PWA deep link), with an explicit explanation ("We use your
location to provide nearby weather and lightning safety alerts"), and handles:
granted, denied, unavailable, low-accuracy (>1000m), and stale (no fresh fix for 5+
minutes) — each with its own banner. Users can also search a state/district/city
instead of granting GPS. Location is never watched/tracked silently in the background
without the user's action, and can be deleted at any time (`DELETE /api/auth/me/location`,
also exposed as a "Delete my location data" button in Settings).

## Production deployment

- **Backend**: `npm run build && npm start` behind a reverse proxy (nginx/Caddy) that
  terminates TLS; set `NODE_ENV=production` (this enforces `JWT_SECRET` and IMD
  credential checks at boot — see `assertProductionSecrets` in `src/config/env.ts`).
  Run behind a process manager (systemd/pm2) and put SQLite's file on persistent,
  backed-up storage (or migrate to Postgres for multi-instance deployments).
- **Frontend**: `npm run build` produces a static `dist/` (installable PWA with a
  service worker that explicitly does **not** cache `/api/*` responses — see
  `vite.config.ts` — so a stale cached risk assessment can never be served as if it
  were current). Serve behind the same TLS-terminating proxy, same origin as the API
  (or configure `CORS_ORIGIN`).
- Replace the placeholder `favicon.svg`-based PWA icons with real 192x192/512x512 PNGs
  before shipping to app stores / install banners that require them.

## Monitoring

- `GET /api/health` — liveness + last successful data fetch.
- `GET /api/admin/overview` (admin auth) — API health (consecutive failures, failure
  rate, last success/failure), active provider, alert volume (24h), user count, current
  thresholds, rate-limit config, push-configured status.
- `GET /api/admin/audit-log` — recent privileged actions (logins, registrations, test
  alerts sent, consent changes, account/location deletions).
- All requests are logged via Winston (JSON, to stdout) — wire to your log aggregator
  of choice.

## Security

- HTTPS is expected to be terminated by the deployment's reverse proxy (see
  Production deployment).
- `helmet()` security headers, CORS restricted to `CORS_ORIGIN`, `express-rate-limit`
  on all API routes plus a stricter limiter on `/api/auth/*`.
- Passwords hashed with `bcryptjs` (cost 12); JWT auth with configurable expiry;
  role-based (`user`/`admin`) route guards (`requireAuth`/`requireAdmin`).
- All request bodies/queries validated with Zod before touching business logic.
- Secrets (JWT secret, IMD/IITM API keys, VAPID keys, admin bootstrap credentials) are
  environment variables only — never in frontend bundles or source control
  (`.env` is git-ignored; `.env.example` has no real values).
- SQLite file permissions should be restricted to the backend process's user in
  production; consider disk-level encryption for the volume it lives on.

## Privacy

- Explicit, plain-language consent copy before requesting location.
- `DELETE /api/auth/me/location` deletes stored precise location without deleting the
  account; `DELETE /api/auth/me` deletes the account and all associated data (location,
  settings, family links, cascades via `ON DELETE CASCADE`).
- Family Safety location/alert sharing is opt-in per member (`consent_status: pending
  until explicitly accepted`) — nobody is tracked without their own consent.
- The backend does not retain a location history — only the most recent fix per user
  (`user_locations`, single row per user, overwritten on each update).

## Multilingual support

The UI ships with **11 languages**: English, Hindi, Telugu, Tamil, Kannada, Malayalam,
Marathi, Bengali, Gujarati, Punjabi, and Odia (`frontend/src/i18n/locales/*.json`).
These are best-effort community-style translations covering the full UI (onboarding,
home, safety center, settings, farmer mode, family safety, emergency, admin, AI
assistant) — **they have not been professionally reviewed**, and the Settings screen
says so. Please have a native speaker verify safety-critical wording in each language
before relying on it for a real emergency. This is a different (larger or smaller)
language count than any other product; that's a fact about this codebase, not a claim
about matching anyone else's language coverage.

## Known limitations

This is a genuinely working, end-to-end application (not a static mockup) — but please
read this before treating it as production-ready for real safety-critical use:

1. **No real IMD/IITM data by default.** `DATA_PROVIDER=demo` ships as the default and
   uses synthetic, clearly-labeled sample data. Real deployment requires a direct,
   authorized data agreement with IMD (and separately IITM for lightning-location data)
   and filling in the corresponding `.env` credentials — this repository does not, and
   cannot, include those.
2. **CAP polygon simplification.** `ImdCapProvider` reduces official warning areas to a
   center point + radius for distance math. Real CAP `<polygon>` shapes can be
   irregular; a production integration should do proper point-in-polygon testing
   instead of circle approximation.
3. **Village/district/city search is a small curated reference list**
   (`backend/src/data/india-locations.json`, ~30 major cities), not an exhaustive
   official gazetteer, and only approximate to city-centroid precision.
4. **Background monitoring is best-effort.** It only works while the browser/OS grants
   it (a backgrounded/closed tab loses live polling; Web Push still works if VAPID keys
   are configured and the browser/OS delivers it). The app does not and must not claim
   guaranteed 24/7 protection.
5. **Translations are best-effort**, not professionally localized/reviewed (see above).
6. **AI Safety Assistant is rule-based**, grounded in the same risk engine as the rest
   of the app — not a general LLM. It explicitly says "I cannot confirm current
   lightning conditions..." when data is unavailable or stale rather than guessing,
   by design.
7. **PWA icons are a placeholder SVG** (see Production deployment) — supply real
   192x192/512x512 PNGs before relying on install banners that require them.
8. **Single-instance SQLite** by default; horizontal scaling needs a shared database
   (Postgres/MySQL) and a shared cache (Redis) in place of the in-process `TtlCache`.
9. **No third-party security audit or penetration test has been performed.** Standard
   good practices are followed (see Security), but this has not been independently
   verified.

## No false claims

This app deliberately avoids claiming "100% accurate", "guaranteed safety", "always
detects lightning", or any government/IITM/IMD/MoES/NDMA affiliation it doesn't
actually have. Every risk assessment is labeled with its real source, timestamps, and
demo/stale/unavailable status, and the UI is designed so a user understands their
situation — including its uncertainty — in well under 5 seconds.
