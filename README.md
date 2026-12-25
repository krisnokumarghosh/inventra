# Inventra

Inventra is a multi-tenant inventory management system for retailers, distributors, wholesalers and businesses with several warehouses.

"Multi-tenant" means many companies use the same app, and each company only sees its own data.

## Where we are now

| Part | Status |
| --- | --- |
| Landing page | Done (the figures and testimonials are sample content) |
| Registration, login, logout | Done |
| Create organization | Done. New organizations start on the free Starter plan |
| Join organization | Not built yet |
| Dashboard | Role-based sidebar and home page. Sections that are not built yet show a placeholder |
| Products and categories | Done |
| Warehouses | Done: add, edit, archive. Bins are not built yet |
| Stock | Done: levels, batches, expiry, opening stock and history |
| Adjustments | Done: correct a count, change a condition, remove stock. There is no approval step yet |
| Suppliers | Done: contact details, delivery and payment days, products with prices, cheapest supplier. Performance and payments need purchase orders first |
| Transfers, purchase orders, sales, finance | Not built yet |

## Tech stack

| Tool | What we use it for |
| --- | --- |
| Next.js 16 (App Router) + React 19 | Pages and server code in one project |
| TypeScript | Type safety |
| Tailwind CSS 4 + HeroUI 3 | Styling and ready-made buttons, links and toasts |
| Motion, Lenis | Animations and smooth scrolling |
| Better Auth | Sign up, log in and sessions |
| Prisma 7 | Talking to the database from TypeScript |
| PostgreSQL on Neon | The hosted database |

## Run it on your computer

1. Install the packages:

   ```bash
   npm install
   ```

2. Create a file named `.env` in the project root. Ask a teammate for the values, and never commit this file.

   ```bash
   DATABASE_URL=          # Neon connection string
   DIRECT_URL=            # Neon direct connection string (not used by the code yet)
   BETTER_AUTH_SECRET=    # long random string
   BETTER_AUTH_URL=http://localhost:3000
   NEXT_PUBLIC_BASE_URL=http://localhost:3000   # the site's own address, used by serverFetch and serverMutation
   ```

3. Create the database tables and generate the Prisma client:

   ```bash
   npx prisma migrate deploy
   npx prisma generate
   ```

4. Start the app and open <http://localhost:3000>:

   ```bash
   npm run dev
   ```

## Architecture

```text
Browser (pages and forms)
   |
   |  auth-client.ts sends sign-up / log-in requests
   v
/api/auth/*  (Next.js route)
   |
   v
auth.ts (Better Auth: checks the data, creates the user and session)
   |
   v
prisma.ts (Prisma)  --->  PostgreSQL on Neon
```

Pages run on the server by default. A file starts with `"use client"` only when it needs state, effects or animation.

## Folder structure

```text
inventra/
├── prisma/
│   ├── schema.prisma          # database tables
│   └── migrations/            # history of database changes
├── prisma7.config.ts          # Prisma settings
├── public/images/             # photos
└── src/
    ├── app/                   # routes: one folder = one URL
    │   ├── layout.tsx         # root layout: fonts and toasts
    │   ├── globals.css        # colors, text sizes, toast styles
    │   ├── error.tsx          # shown when a page fails (global-error.tsx if the root layout fails)
    │   ├── not-found.tsx      # 404 page
    │   ├── (home)/            # public pages with navbar and footer
    │   │   ├── page.tsx       # /
    │   │   ├── register/      # /register
    │   │   ├── login/         # /login
    │   │   └── onboarding/    # /onboarding and /onboarding/create (signed-in users only)
    │   ├── (dash)/dashboard/  # /dashboard (organization members only)
    │   │   ├── owner/         # one folder per role: owner, admin, sales-manager, ...
    │   │   ├── layout.tsx     # sidebar and content panel
    │   │   └── loading.tsx    # shown while a page loads
    │   └── api/
    │       ├── auth/[...all]/ # Better Auth endpoints
    │       ├── organizations/ # read and create organizations
    │       ├── products/      # list, add, edit and archive products
    │       ├── categories/    # list, add and rename categories
    │       ├── warehouses/    # list, add, edit and archive warehouses
    │       ├── stock/         # stock levels, one product's stock, opening stock
    │       ├── adjustments/   # list and make stock adjustments
    │       └── suppliers/     # list, add, edit and archive suppliers, and their prices
    ├── components/
    │   ├── home/              # landing page sections, navbar, menu, footer
    │   ├── authentication/    # login and registration forms, log out
    │   ├── dashboard/         # sidebar, page header, dashboard pages
    │   ├── onboarding/        # organization choice and creation
    │   └── ui/                # small shared pieces
    ├── lib/
    │   ├── auth.ts            # Better Auth setup (server)
    │   ├── auth-client.ts     # auth functions for the browser
    │   ├── prisma.ts          # database connection
    │   ├── dashboard-menu.ts  # which role can open which page
    │   ├── product.ts         # product rules and who may edit, used by browser and server
    │   ├── stock.ts           # stock rules and who may add it, used by browser and server
    │   ├── adjustment.ts      # adjustment rules and reasons, used by browser and server
    │   ├── warehouse.ts       # warehouse rules and plan limits, used by browser and server
    │   ├── supplier.ts        # supplier rules and who may edit, used by browser and server
    │   ├── list.ts            # filters and page numbers for every list
    │   ├── organization.ts    # organization options and rules, used by browser and server
    │   ├── actions/           # server actions the forms call
    │   ├── core/              # serverFetch, serverMutation and session helpers
    │   ├── validation.ts      # form rules, used by browser and server
    │   ├── toasts.tsx         # successToast() and errorToast()
    │   └── styles.ts          # shared input style and easing
    └── generated/prisma/      # created by `prisma generate`, not in Git
```

The `(home)` folder name is only for grouping. It does not appear in the URL.

## What we did

1. **Landing page:** built the homepage with animations, with a green and yellow theme styled after [remofrit.be](https://www.remofrit.be/).
2. **Database and auth:** set up Better Auth, Prisma and Neon PostgreSQL.
3. **Registration:** name, email, password and an optional phone number.
4. **Login:** after registering or logging in, the user goes to `/onboarding`.
5. **Onboarding:** two choices, "Create organization" and "Join organization".
6. **Navigation:** a full-screen animated menu. The navbar stays at the top and turns frosted when you scroll.
7. **Messages:** toast notifications for success and errors.
8. **Design:** the auth and onboarding screens follow the same style as the homepage.
9. **Products:** search, filter, sort, add, edit and archive, with categories. Photos come from [Lummi](https://www.lummi.ai/license).
10. **Warehouses, stock and adjustments:** see [How stock works](#how-stock-works).
11. **Suppliers:** who the company buys from, what they charge, and which one is cheapest.

## How sign-up works

1. The form checks the fields and shows errors under them.
2. The server checks the name and phone again, because a request can skip the form.
3. Better Auth stores a hashed password, never the plain one.
4. The new user is signed in and sent to `/onboarding`.

Rules: the password needs at least 8 characters. The phone number is optional, but if given it must be exactly 11 digits.

Every new user has `isSuperAdmin: false`. Users cannot change it from a form or a request.

## How stock works

1. Nobody types a new number over an old one. Every change adds a row to `stock_movement`, and the amount in `stock` changes in the same transaction.
2. Opening stock can be entered once per product, batch and warehouse. A second try is refused, so a double click cannot double the stock.
3. The product is locked during a change, and the database refuses any amount below zero.
4. A batch can be used up to and including its expiry date, in the organization's time zone. After that it counts as expired.
5. A product is "low" when what is available is at or below its minimum, counted over all warehouses.
6. An adjustment needs a reason. Changing a condition adds two rows, out of one condition and into the other, so the history always adds up.
7. The adjustment form sends the number the person saw. If the stock is different by then, nothing changes and they are asked to look again.
8. Each movement keeps the product's cost price of that moment. Stock value and FIFO are not calculated yet.
9. Reserved and in transit stay at 0 until sales orders and transfers are built.

Active warehouses per plan: Starter 1, Growth 5, Scale unlimited.

## Database tables

| Table | Holds |
| --- | --- |
| `user` | name, email, phone, `isSuperAdmin` |
| `account` | login method and hashed password |
| `session` | who is signed in |
| `verification` | temporary codes (not used yet) |
| `organization` | name, business email, type, currency, time zone, brand color, plan, status |
| `member` | which user belongs to which organization, and their role |
| `category` | product groups, up to two levels |
| `product` | name, SKU, barcode, photo, unit, prices, stock levels, status |
| `warehouse` | name, address, status |
| `stock` | how much of a product, per batch, is in a warehouse now |
| `stock_movement` | every change to stock. Rows are only added |
| `stock_adjustment` | who corrected stock, how much and why. Rows are only added |
| `supplier` | a business the company buys from: contact, delivery and payment days, status |
| `supplier_product` | what a supplier charges for one product |
| `audit_log` | who changed what, including refused attempts |

To change a table, edit `prisma/schema.prisma`, then run:

```bash
npx prisma migrate dev --name what_you_changed
npx prisma generate
```

Commit the new migration folder so everyone gets the same change.

## Before you push

```bash
npm run lint
npx tsc --noEmit
npm run build
```

There are no automated tests yet.

## Rules for new features

- Filter every company's data by organization **on the server**.
- Check the user's permission **on the server** for every action.
- Use the colors and text sizes in `globals.css`.
- Read [AGENTS.md](AGENTS.md) for the full coding rules.

## Next steps

- Join organization (invitations)
- User roles and permissions
- Transfers, receiving and dispatch
- Password reset
