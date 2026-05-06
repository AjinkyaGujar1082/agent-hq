# SecureCRM — Agent Guide

This file is the canonical reference for any Claude Code (or other AI agent) session
working on this codebase. **Read this file first.** It is intentionally short, scannable,
and complete.

---

## What this app is

A self-hosted CRM for a CCTV / security-products business in India.
Two human users (a husband-and-wife shop). Modules: leads, customers, sites,
inventory (cameras / DVRs / NVRs / accessories), installations, AMC contracts,
service tickets, dashboard.

**Owner profile**: non-technical small-business owner. Always write user-facing
guidance in plain English with copy-pasteable commands. Use ₹ formatting.
Default sample data should sound Indian (Sharma, Patel, Pune addresses, etc.).

---

## Tech stack (do not change without reason)

| Layer | Choice | Why |
|---|---|---|
| Frontend | React 18 + Vite + TypeScript + Tailwind | Fast, small, no SSR needed |
| Backend | Express + better-sqlite3 (Node 22+) | Single-file DB, no external services |
| Auth | JWT in localStorage + bcryptjs | Simple, 2 users only |
| Process model | One Node process serves API + built SPA on port 4000 | One thing to start |

**No Netlify. No Supabase. No Postgres. No Redis. No Docker required.** The whole
app must run from `npm install && npm start` on a Windows laptop.

---

## Repo layout

```
.
├── CLAUDE.md              ← this file
├── README.md              ← user-facing readme
├── package.json           ← deps + scripts
├── index.html             ← Vite entry
├── vite.config.ts         ← /api → :4000 proxy in dev
├── tailwind.config.js     ← brand colors
├── tsconfig*.json         ← TS configs (no netlify globs!)
├── .env.example           ← copy to .env
│
├── server/                ← Express API + DB
│   ├── index.js           ← entrypoint, mounts routes, serves dist/
│   ├── auth.js            ← JWT helpers + requireAuth middleware
│   ├── db/
│   │   ├── index.js       ← opens SQLite, runs schema.sql
│   │   ├── schema.sql     ← ALL tables (single source of truth)
│   │   └── seed.js        ← creates 2 users + 12 sample products
│   └── routes/
│       ├── auth.js        ← /api/auth/{login,me,change-password}
│       ├── leads.js       ← /api/leads (+ /:id/convert)
│       ├── customers.js   ← /api/customers
│       ├── sites.js       ← /api/sites (returns nested data on /:id)
│       ├── products.js    ← /api/products (+ /:id/stock for adjustments)
│       ├── installations.js ← /api/installations (TX-decrements stock)
│       ├── amc.js         ← /api/amc (+ /:id/renew)
│       ├── tickets.js     ← /api/tickets
│       └── dashboard.js   ← /api/dashboard (aggregates for home page)
│
├── src/                   ← React SPA
│   ├── main.tsx           ← BrowserRouter root
│   ├── App.tsx            ← all routes + auth gate
│   ├── index.css          ← Tailwind + .btn/.input/.card utility classes
│   ├── components/
│   │   ├── Layout.tsx     ← sidebar + main outlet
│   │   ├── Sidebar.tsx    ← nav links + user/logout
│   │   ├── PageHeader.tsx ← title/subtitle/actions row
│   │   ├── Modal.tsx      ← reusable dialog
│   │   └── Badge.tsx      ← color-coded status pills
│   ├── lib/
│   │   ├── api.ts         ← fetch wrapper, JWT, query strings, 401 redirect
│   │   ├── auth.tsx       ← AuthProvider context (login/logout/me)
│   │   ├── types.ts       ← all entity types
│   │   └── format.ts      ← inr(), fmtDate(), daysFromNow()
│   └── pages/             ← one .tsx per route (Login, Dashboard, Leads,
│                             Customers, CustomerDetail, Sites, SiteDetail,
│                             Inventory, Installations, NewInstallation,
│                             InstallationDetail, AMC, Tickets)
│
├── data/                  ← SQLite DB lives here (git-ignored)
│   └── crm.db             ← created on first run
│
└── screenshots/           ← reference UI screenshots + harness
    ├── seed-demo.mjs      ← populates rich Indian-business sample data via REST
    ├── take.mjs           ← Playwright script — captures all pages as PNGs
    └── *.png              ← 12 reference screenshots (committed)
```

---

## How to run

### First time setup
```bash
npm install
npm run seed
npm start
```
Open http://localhost:4000. Login `owner@securecrm.local` / `owner123`.

### Daily dev (with hot reload on both server and web)
```bash
npm run dev
```
Vite at :5173 proxies `/api/*` to Express at :4000. Code changes reload automatically.

### Production build
```bash
npm run build && npm start
```
SPA is built to `dist/`, Express serves it from port 4000.

### Regenerate screenshots
```bash
npm run screenshots
```
Boots server, seeds Indian-flavored demo data, drives Playwright through all 12 pages.
Requires Chromium — set `CHROME_PATH=/path/to/chrome` env var if Playwright's
auto-download is blocked (sandbox path: `/opt/pw-browsers/chromium-1194/chrome-linux/chrome`).

---

## Default credentials

```
owner@securecrm.local   / owner123
coowner@securecrm.local / coowner123
```

Created by `npm run seed`. Skipped if users already exist.

---

## Database schema — quick reference

All in `server/db/schema.sql`. **To change schema: edit that file, then delete
`data/crm.db` and re-run `npm run seed`.** No migrations framework — simple
"drop and recreate" is acceptable since real data volume is tiny (≤ 1000 rows
ever).

| Table | Purpose | Key relationships |
|---|---|---|
| `users` | the 2 humans | bcrypt-hashed passwords |
| `leads` | inquiries pre-conversion | optional `lead_id` on customers |
| `customers` | converted leads | has many sites |
| `sites` | physical locations | belongs to customer; has installations + amc + tickets |
| `products` | inventory catalog | tracked stock_qty + reorder_level |
| `stock_movements` | audit log | every stock change writes a row |
| `installations` | a job at a site | has many `installation_items` |
| `installation_items` | products on a job | qty, unit_price, serial_numbers, warranty_until |
| `amc_contracts` | annual maintenance | has start_date, end_date, status |
| `tickets` | customer service | priority + status + resolution |

**Foreign keys are enforced** (`PRAGMA foreign_keys = ON`).

---

## API conventions

- All endpoints under `/api/*`
- All require `Authorization: Bearer <jwt>` header **except** `/api/auth/login`
- 401 returns make the React client clear the token and redirect to `/login`
- Errors return `{ "error": "human message" }` with appropriate HTTP status
- Lists support `?q=` (search), `?status=`, `?customer_id=`, `?expiring=N` etc.
  See each route file for what it accepts
- Mutations on resources with related rows (deleting a customer deletes their
  sites/installations/AMCs/tickets via `ON DELETE CASCADE`)

### Special endpoints worth knowing

| Endpoint | Why it's interesting |
|---|---|
| `POST /api/leads/:id/convert` | Creates customer from lead, marks lead won |
| `POST /api/products/:id/stock` | Body `{change_qty, reason}` — adjust stock + audit log |
| `POST /api/installations` | **TX-decrements stock** for every line item, auto-calcs warranty |
| `DELETE /api/installations/:id` | **Reverts stock** changes |
| `POST /api/amc/:id/renew` | Body `{months, amount?}` — clones contract forward |

---

## Frontend conventions

- **All API calls go through `src/lib/api.ts`** — never `fetch` directly in pages.
  It handles JWT, 401, error parsing.
- **Use the typed entities in `src/lib/types.ts`** — extend them when adding fields.
- **Currency**: always `inr(value)` from `src/lib/format.ts` (renders as `₹X,XXX`).
- **Dates**: `fmtDate()` for short, `fmtDateTime()` for tickets, `daysFromNow()` for
  countdown badges.
- **Status colors**: defined once in `src/components/Badge.tsx`. Add new keys there.
- **Forms**: use `<input className="input">`, `<select className="select">`,
  `<textarea className="textarea">`, `<label className="label">`. These map to
  `src/index.css` Tailwind components. Never reach for custom styles.
- **Buttons**: `btn-primary`, `btn-secondary`, `btn-danger`. No raw `<button>` styles.
- **Modal pattern**: import `Modal` from components; controlled `open` prop;
  use forms inside that call `api()` and `setOpen(false)` on success.

---

## How to add a feature (recipe)

### Add a new field to an existing entity (e.g. `customers.whatsapp`)

1. **Schema**: add `whatsapp TEXT` to `customers` in `server/db/schema.sql`.
2. **Reset DB**: `rm data/crm.db && npm run seed` (or use `ALTER TABLE` if you
   need to preserve data — but for this app dropping is fine).
3. **Backend**: add `whatsapp: b.whatsapp || null` to the INSERT and UPDATE in
   `server/routes/customers.js`.
4. **Type**: add `whatsapp?: string` to `Customer` in `src/lib/types.ts`.
5. **UI**: add the input field to the customer modal in `src/pages/Customers.tsx`
   (look at `phone` for a pattern to copy).
6. Test by filling the form and reloading.

### Add a new page

1. Create `src/pages/MyPage.tsx`. Start with `<PageHeader title="..." />`.
2. Add the route in `src/App.tsx` inside `<Route element={<Protected><Layout/></Protected>}>`.
3. Add a sidebar link in `src/components/Sidebar.tsx` (`items` array).
4. If you need backend, add a route file in `server/routes/` and wire it in
   `server/index.js` with `app.use("/api/...", requireAuth, myRoutes)`.

### Add a new product category

Two options:
- **Soft**: just type the new category in the New Product modal — there's no
  enum. The dropdown in `src/pages/Inventory.tsx` has a hard-coded list — add
  to that array.

---

## Common issues — fixes

| Symptom | Fix |
|---|---|
| `EADDRINUSE :::4000` | Another instance is running. `pkill -f 'node server'` (Mac/Linux) or kill the Command Prompt window (Windows). Or set `PORT=5000` in `.env`. |
| `npm run seed` did nothing | Users already exist. To reset: delete `data/crm.db` then re-run. |
| Forgot password | Easiest: delete `data/crm.db`, re-run `npm run seed`, accept that you lose data. Or write a one-liner: `node -e "import('bcryptjs').then(b=>console.log(b.default.hashSync('newpass',10)))"` then `UPDATE users SET password_hash = '...' WHERE email = '...'`. |
| `database is locked` | A stale connection from another Node process. Kill all node processes. SQLite is single-writer. |
| Build fails with TS error | Run `npm run build` and read the error. Most often a missing field in `src/lib/types.ts`. |
| Login works in dev but not prod | The dev server uses Vite proxy; in prod you serve SPA from Express. Check `dist/` exists (`npm run build` first). |
| Stock count wrong after edit | The Inventory edit modal **disables** stock_qty when editing — by design. Use the ↑ adjust-stock button to change it (it writes to `stock_movements`). |
| Screenshots fail with "browser not found" | `npx playwright install chromium` to download. If sandbox blocks downloads: set `CHROME_PATH=/opt/pw-browsers/chromium-*/chrome-linux/chrome`. |
| Can't access from wife's phone | Open Windows Firewall inbound rule for TCP :4000. Then `http://YOUR-PC-IP:4000` from her phone on same WiFi. |
| `tsconfig.node.json` references `netlify/**` | Remove that glob (already removed in commit `7c9cf43`). |

---

## Things NOT to do

- ❌ **Don't introduce a new database.** SQLite is enough — never propose Postgres or Mongo.
- ❌ **Don't add SSR / Next.js.** Vite SPA is correct here.
- ❌ **Don't add a state manager** (Redux, Zustand). React state + the auth context are enough.
- ❌ **Don't add a new auth provider** (OAuth, magic links). Two users with passwords is the spec.
- ❌ **Don't bring back Netlify.** No serverless functions. One Node process.
- ❌ **Don't skip stock-movement audit rows** when changing inventory. The history matters.
- ❌ **Don't leave `console.log`s** in committed code unless debugging the seed/screenshot scripts.
- ❌ **Don't write SQL outside `server/db/`.** Routes use prepared statements only.

---

## Deployment options (in order of preference for this user)

1. **Local PC, daily use**: `npm start`, browser → `http://localhost:4000`. Make a
   `start-crm.bat` on Windows that double-clicks to start.
2. **Local PC + own domain via Cloudflare Tunnel**: free, runs on the user's PC,
   gives `https://crm.yourdomain.com` accessible from anywhere. Recommend this
   when they want phone access from outside the shop.
3. **VPS (Hetzner, DigitalOcean) + own domain**: ₹400-800/month, always on.
   Only suggest when local PC isn't an option.

**Never propose AWS, GCP, Vercel, Netlify, or anything that requires a credit card
just to deploy.** Keep it simple.

---

## Tone for user-facing communication

- Plain English, short sentences. The owner is busy and not technical.
- Always give exact commands or click-paths, not "go to settings and configure X".
- Money: ₹ format, Indian comma grouping (1,00,000 not 100,000).
- When something goes wrong, give the fix in the **first** sentence, not a diagnosis.
- Never say "as an AI" or hedge with "I think". Say what to do.
- Never invent product specs or model numbers — only use what's in the seed file.

---

## When you're stuck

1. **Re-read this file.**
2. Look at `screenshots/*.png` to see what each page is supposed to look like.
3. Run `npm run dev` and click around — most "bugs" are visible in 30 seconds.
4. Check `data/crm.db`: `sqlite3 data/crm.db ".schema customers"` to confirm
   the live schema matches `server/db/schema.sql`.
5. If you broke the DB, `rm data/crm.db && npm run seed` is always safe.
