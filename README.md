# SamyPrint — مكتبة السامي

An online print-ordering platform for a print & stationery shop in Damanhour, Egypt.
Customers upload a file, choose the print options and get a tracking code; the shop sees every
order in an admin panel, sets the price and moves it through printing → ready → delivered.

**Live:** https://samyprint.pages.dev
(shop page `/`, order wizard `/print`, tracking `/track`, admin panel `/admin`)

## Stack

| Part | What it is |
| --- | --- |
| `web/` | React 18 + TypeScript + Vite + Tailwind front end, deployed to Cloudflare Pages |
| `api/` | Hono API on Cloudflare Workers — orders, prices, settings, admin auth, file storage |
| Storage | Cloudflare D1 (SQLite) for orders and settings, KV for the uploaded customer files |

The API URL is baked in at build time through `VITE_API_URL` (see `web/.env.production`).

## What it does

- Shop showcase with services, photos, hours, address, map, phone and WhatsApp buttons.
- Print-order wizard: PDF upload, paper size, color or mono, copies, duplex, notes, customer details, then a tracking code.
- Customer tracking page by code with live status.
- Admin panel: order queue, file download, price setting, status changes, shop open/closed switch, price rates.
- The customer's file is deleted automatically once the order is marked delivered or cancelled.
- Prices are always confirmed by the shop on WhatsApp before printing; the site never charges anyone.

## Run locally

```bash
npm install
npm run dev -w web            # front end on Vite
cd api && npx wrangler dev    # API on the Workers runtime
```

## Deploy

```bash
# API (Worker + D1 + KV)
cd api
npx wrangler d1 create samyprint-db            # paste the id into wrangler.toml
npx wrangler kv namespace create PRINT_FILES   # paste the id into wrangler.toml
npx wrangler d1 execute samyprint-db --remote --file=migrations/0001_init.sql
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put AUTH_SECRET
npx wrangler deploy

# Web (Cloudflare Pages)
cd ../web
npm install
VITE_API_URL=https://<your-worker>.workers.dev npm run build
npx wrangler pages deploy dist --project-name samyprint --branch main
```

## Configuration

`api/wrangler.toml` holds the D1 and KV bindings (ids replaced with placeholders here, create
your own and paste them in), the shop name, the phone numbers the site shows and
`ALLOWED_ORIGIN` for CORS. Secrets are never in the repo: `ADMIN_PASSWORD` and `AUTH_SECRET`
are set with `wrangler secret put`.

## Notes

- No customer-facing price is presented as final; the shop confirms it on WhatsApp.
- The admin session is a signed token kept in the browser; there is no public sign-up.
- Built and maintained as a real product for a working shop, not a demo.
