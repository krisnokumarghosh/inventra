# Inventra

Inventra (called StockPilot 360 in the product requirements) is a multi-tenant inventory management system for retailers, distributors, wholesalers and businesses with several warehouses. Many organizations use the same app, and each one only sees its own data.

The figures, products and testimonials on the landing page are sample content.

## What is built

| Area | What you can do |
| --- | --- |
| Accounts | Register, verify your email, log in and out, reset a forgotten password |
| Organizations | Create one, invite people by link, ask to join with the organization ID, custom roles (Growth and Scale) |
| Products | Products, two levels of categories, variants, packs, serial numbers, CSV import and export |
| Stock | Levels by condition, batches and expiry, opening stock, adjustments (with optional approval), cycle counts, reorder list |
| Warehouses | Warehouses, bins, transfers between them |
| Purchasing | Suppliers and prices, purchase requests, quotations, purchase orders, receiving (partial deliveries too) |
| Sales | Sales orders, reservations, backorders, packing and dispatch, returns from customers and to suppliers |
| Finance | Stock value (FIFO and weighted average), costs and profit, supplier payments, reports with CSV |
| Insights | Fast and slow movers, dead and aging stock, forecast, risk, expiry, holding cost, supplier performance, user activity |
| Administration | Audit history, settings (currency, time zone, date format, tax rate, logo), plans and billing |
| Super Admin | Platform overview, organizations (suspend, change plan, give a trial), accounts, subscriptions, usage, security, audit, CSV exports |
| Display | Light and dark theme |

Limits to know about:

- Payments for plans use Stripe's **test mode** only, so no real money moves. A plan is paid once and does not expire.
- Sales tax is shown on order totals. It is not stored on the order and does not change costs.
- The newsletter form on the landing page does not send anything.

## Roles

Owner, Admin, Inventory manager, Warehouse manager, Procurement officer, Sales manager, Finance officer and Viewer belong to a membership in an organization. A Viewer can look but not change anything. A custom role starts from one of these and can only take access away.

Which role opens which section is listed once, in [`src/lib/dashboard-menu.ts`](src/lib/dashboard-menu.ts). Who may change what is checked again by each API route: see [docs/api.md](docs/api.md).

Super Admin is separate. It is the `isSuperAdmin` flag on a user, which no form can set: it has to be set in the database. A Super Admin account cannot create an organization or ask to join one.

| Plan | Users | Active warehouses | Price (test mode) |
| --- | --- | --- | --- |
| Starter | 10 | 1 | Free |
| Growth | No limit | 5 | $49 once |
| Scale | No limit | No limit | $99 once |

## Tech stack

Next.js 16 (App Router, React Compiler), React 19, TypeScript, Tailwind CSS 4, HeroUI 3, Motion, Lenis, Better Auth, Prisma 7 with PostgreSQL, Stripe, Nodemailer and Vitest.

## Setup

1. Install the packages:

   ```bash
   npm install
   ```

2. Create `.env` in the project root with these names. Ask a teammate for the values and never commit the file.

   | Name | What it is for |
   | --- | --- |
   | `DATABASE_URL` | PostgreSQL connection string |
   | `BETTER_AUTH_SECRET` | Long random string Better Auth signs sessions with |
   | `BETTER_AUTH_URL` | The app's address, for Better Auth |
   | `NEXT_PUBLIC_BASE_URL` | The app's address. Pages call the API through it |
   | `SMTP_USER` | Gmail address that sends verification, reset and receipt emails |
   | `SMTP_PASSWORD` | Its app password |
   | `STRIPE_SECRET_KEY` | A Stripe test key. Anything else is refused |

   Without the SMTP values, new accounts cannot verify their email and so cannot log in.

3. Create the tables and generate the Prisma client. The first command changes the database that `.env` points at, so check which one that is.

   ```bash
   npx prisma migrate deploy
   npx prisma generate
   ```

4. Start the app and open <http://localhost:3000>:

   ```bash
   npm run dev
   ```

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type check |
| `npm test` | Unit tests (no database) |
| `npm run test:coverage` | Unit tests with coverage, report in `coverage/` |

## Changing the database

Edit `prisma/schema.prisma`, then run `npx prisma migrate dev --name what_you_changed` against a development database and `npx prisma generate`. Commit the new migration folder.

## More

- [Architecture and data model](docs/architecture.md)
- [API routes](docs/api.md)
- [Testing](docs/testing.md)
- [AGENTS.md](AGENTS.md): coding and product rules
