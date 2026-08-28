# BharatLegal AI — Cyber Crime Complaint Center

Report a cybercrime by voice or text, organize evidence, get an AI-assisted
factual complaint draft, and get guided help filing it with the official
[National Cyber Crime Reporting Portal](https://cybercrime.gov.in/).

## Honesty guarantees this app is built around

- **No fake submissions.** There is no authorized, technically-supported
  submission API for cybercrime.gov.in available to this app (see
  `src/lib/portal.ts` — `officialSubmissionAvailable()` is hard-coded to
  `false` and documents why). The app never scrapes the portal, bypasses its
  CAPTCHA, or automates it in any unauthorized way.
- **No invented acknowledgment/case numbers.** The official acknowledgment
  number is only ever *entered by the user* after they file on the real
  portal themselves (`src/app/api/complaints/[id]/official-ack/route.ts`). It
  is stored and displayed clearly separate from the app's own internal
  `BL-CYBER-<year>-<sequence>` reference.
- **No fabricated status updates.** There is no official status-tracking API
  either, so "Track Complaint" only ever shows: (a) the internal workflow
  timeline this app itself generated, and (b) updates the user chooses to
  self-log, explicitly labeled "self-reported, unverified."
- **No invented legal content.** The draft generator (`src/lib/draft.ts`)
  only ever restates facts the complainant supplied — it never adds legal
  sections, authorities, accusations, or outcomes.

If BharatLegal AI is ever granted a real, authorized integration with the
portal, it plugs into `officialSubmissionAvailable()` / the official-ack flow
and the UI can switch from the guided workflow to real automated submission
without changing anything else.

## Getting started

```bash
npm install
cp .env.local.example .env.local   # already generated for this sandbox in .env.local
npm run dev
```

Required environment variables (see `.env.local.example`):

- `EVIDENCE_ENCRYPTION_KEY` — 32 random bytes, base64-encoded. AES-256-GCM
  key used to encrypt uploaded evidence at rest.
- `SESSION_SECRET` — random string (32+ chars) used to sign session cookies.
- `ANTHROPIC_API_KEY` (optional) — enables Claude-powered fact extraction
  from the free-text/voice description (`src/lib/ai.ts`). Without it, the
  app falls back to a transparent regex-based extractor
  (`src/lib/extract.ts`) — no functionality is lost, only the quality of
  auto-filled suggestions the user still has to review and confirm.

In production, provision the two required secrets through a real secrets
manager — never commit `.env.local`.

## Architecture

- **Next.js 16 App Router + TypeScript + Tailwind v4.**
- **Data:** SQLite via `better-sqlite3` (`data/app.db`, gitignored). Simple
  and file-based by design for this scope — swap `src/lib/db.ts` for a
  managed Postgres/MySQL connection to run this multi-instance in production.
- **Auth:** email + password (bcrypt, 12 rounds), signed HttpOnly
  `SameSite=Strict` session cookies (`jose`/HS256) with a 30-minute sliding
  timeout renewed on activity in `src/proxy.ts`.
- **Evidence:** uploaded files are AES-256-GCM encrypted before being
  written to disk (`src/lib/crypto.ts`, `data/evidence/`), SHA-256 hashed
  for integrity, never edited after upload (only created / viewed / securely
  deleted — see "Security" below).
- **Security headers + CSRF:** `src/proxy.ts` sets `X-Frame-Options`,
  `X-Content-Type-Options`, `Referrer-Policy`, a restrictive
  `Permissions-Policy`, and rejects cross-origin state-changing API requests
  as defense-in-depth alongside `SameSite=Strict` cookies.
- **Audit log:** every login, complaint change, evidence access/deletion,
  and approval is recorded in the `audit_log` table (`src/lib/audit.ts`).

## Known scope limits (honest, not hidden)

- **Single role (complainant).** There is no officer/admin console in this
  build — "role-based access" here means each user can only ever see their
  own complaints (enforced in `src/lib/api-guard.ts`), not a multi-role
  staff workflow.
- **PDF export** uses the browser's native print-to-PDF (`/complaints/[id]/print`
  + `window.print()`) rather than a server-side PDF library, to keep the
  dependency surface small. It produces a real, downloadable PDF.
- **Voice input** uses the browser's built-in Web Speech API (Chrome/Edge).
  Browsers without support fall back to typing — no functionality is lost,
  it degrades gracefully.
- **Multilingual voice** covers English, Hindi, Telugu, Tamil, Kannada,
  Malayalam, Marathi and Bengali (`src/lib/voiceLanguages.ts`); the
  complaint draft itself is produced in English, the working language of
  Indian cybercrime authorities.
