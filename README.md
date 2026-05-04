# SecureCRM

A self-hosted CRM tailored for **CCTV and security products businesses**.

Built for small teams (2 users) who need to track:

- **Leads** — capture inquiries, follow-ups, conversion to customers
- **Customers & Sites** — multiple sites per customer (residential / commercial / industrial / government)
- **Inventory** — cameras, DVRs, NVRs, HDDs, cables, accessories with stock tracking & reorder alerts
- **Installations** — line-item invoices, serial numbers, auto-warranty calculation, auto stock decrement
- **AMC Contracts** — annual maintenance contracts with expiry alerts and one-click renewal
- **Service Tickets** — customer complaints, priorities, resolutions, charges
- **Dashboard** — live overview of leads, expiring AMCs, open tickets, low stock, monthly collections

## Stack

- React 18 + TypeScript + Vite + Tailwind CSS
- Express + SQLite (better-sqlite3) — single file DB, zero external services
- JWT auth with bcrypt password hashing
- One Node process serves both the API and the built SPA

## Run locally

```bash
npm install
npm run seed     # creates default users + seeds 12 CCTV products
npm run dev      # starts API (4000) + Vite (5173) concurrently
```

Open http://localhost:5173.

**Default logins:**
- `owner@securecrm.local` / `owner123`
- `coowner@securecrm.local` / `coowner123`

Change passwords in production via `POST /api/auth/change-password`.

## Run in production (single process)

```bash
npm install
npm run build    # builds the SPA to ./dist
npm start        # serves SPA + API on http://localhost:4000
```

Set `JWT_SECRET` and `DB_PATH` via `.env`.

## Project layout

```
server/                # Express API + SQLite
  db/
    schema.sql         # full schema
    index.js           # DB bootstrap
    seed.js            # default users + sample products
  routes/              # auth, leads, customers, sites, products,
                       # installations, amc, tickets, dashboard
  auth.js              # JWT helpers
  index.js             # server entrypoint
src/                   # React SPA
  components/          # Layout, Sidebar, Modal, Badge, PageHeader
  pages/               # Dashboard, Leads, Customers, Sites, Inventory,
                       # Installations, AMC, Tickets + detail pages
  lib/                 # api client, auth context, types, formatters
data/                  # SQLite DB lives here (git-ignored)
```

## Key features

- **Lead → Customer conversion** preserves all contact info and links the customer back to the original lead.
- **Installation auto-decrements stock** in a SQL transaction and creates `stock_movements` audit rows. Deleting an installation reverts the stock.
- **Warranty expiry** is computed automatically from the product's `warranty_months` and the installation date.
- **AMC renewal** copies the contract forward, marks the original as `renewed`, and starts the new period from the previous end date.
- **Dashboard** highlights expiring AMCs (≤30 days), open tickets, lead follow-ups due in the next 7 days, and any product at or below its reorder level.

## License

MIT
