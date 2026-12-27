# Inventra

**Inventra** (also referred to in the product requirements as **StockPilot 360**) is a multi-tenant inventory-management SaaS application. It is designed for businesses that manage products, stock, warehouses, purchasing, sales, returns, and finance.

A multi-tenant system serves multiple organizations from one application. Organization data and actions must always be scoped and authorized on the server for the active organization.

> [!WARNING]
> **The uploaded source archive has two setup/build blockers:**
> 1. It does not contain `prisma/schema.prisma` or `prisma/migrations/`, although `prisma7.config.ts` expects them. Restore the matching canonical schema and migrations before running Prisma migrations or regenerating the client.
> 2. Eleven source files contain literal Git merge-conflict markers (`<<<<<<<`, `=======`, `>>>>>>>`). These are currently part of the source text and can cause parsing/build errors. Resolve the code in each affected file before running the application. Do not simply delete the marker lines without deciding which code should remain.

## Contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [Roles and access](#roles-and-access)
- [Application routes](#application-routes)
- [API route handlers](#api-route-handlers)
- [Project structure](#project-structure)
- [Authentication and organization flow](#authentication-and-organization-flow)
- [Environment variables](#environment-variables)
- [Getting started](#getting-started)
- [Database and Prisma](#database-and-prisma)
- [Scripts and verification](#scripts-and-verification)
- [Important implementation and security notes](#important-implementation-and-security-notes)
- [Current archive limitations](#current-archive-limitations)

## Features

The repository contains application pages and API route handlers for these areas:

| Area | Included functionality represented in the source |
|---|---|
| Accounts | Registration, login, email verification, password reset |
| Organizations | Organization onboarding, invitations, join requests, membership and role management |
| Products | Product catalogue, categories, product details, units/serials, CSV import/export |
| Inventory | Stock overview/details, adjustments, adjustment requests, cycle counts, reorder, insights |
| Warehouses | Warehouses, bins, transfers, receiving and dispatch |
| Procurement | Suppliers, purchase requests/requisitions, quotations, comparison, purchase orders, receiving |
| Sales | Sales orders, reservations, dispatch and returns |
| Finance | Inventory valuation, profit, supplier payments and reports |
| Organization administration | Members, custom roles, audit history, settings and billing |
| Platform administration | Super Admin overview, organizations, users, subscriptions, usage, security, audit and export |
| User experience | Public landing page, responsive dashboard layouts, reusable UI components and theme support |

A route or UI screen existing in the repository does not, by itself, prove that the complete workflow is tested or production-ready.

## Technology stack

| Technology | Purpose |
|---|---|
| Next.js 16 (App Router) | Routing, layouts, server rendering and API route handlers |
| React 19 | UI |
| TypeScript | Application language and static typing |
| Tailwind CSS 4 | Styling |
| HeroUI 3 | UI components |
| Motion | UI animation |
| Lenis | Smooth scrolling |
| lucide-react, react-icons | Icons |
| Better Auth | Authentication and session management |
| Prisma 7 | ORM and database access |
| PostgreSQL | Relational database |
| `@prisma/adapter-pg` | PostgreSQL adapter |
| Stripe | Billing checkout integration (test key expected) |
| Nodemailer | Email delivery |
| Vitest | Unit testing |
| ESLint | Linting |

## Roles and access

The organization roles represented in the dashboard are:

- Owner
- Admin
- Inventory Manager
- Warehouse Manager
- Procurement Officer
- Sales Manager
- Finance Officer
- Viewer

The role-specific dashboard home routes and page sections found in this archive are listed below. `[id]` and `[orderId]` are dynamic route parameters.

| Role | Dashboard home | Page routes found in source |
|---|---|---|
| `owner` | `/dashboard/owner` | `/adjustments`, `/audit`, `/billing`, `/counts`, `/counts/[id]`, `/dispatch`, `/dispatch/[id]`, `/insights`, `/members`, `/payments`, `/products`, `/products/[id]`, `/profit`, `/purchase-orders`, `/purchase-orders/[id]`, `/quotations`, `/quotations/[id]`, `/receiving`, `/receiving/[orderId]`, `/reorder`, `/reports`, `/requisitions`, `/requisitions/[id]`, `/reservations`, `/returns`, `/returns/[id]`, `/sales-orders`, `/sales-orders/[id]`, `/settings`, `/stock`, `/stock/[id]`, `/suppliers`, `/suppliers/[id]`, `/transfers`, `/transfers/[id]`, `/valuation`, `/warehouses`, `/warehouses/[id]` |
| `admin` | `/dashboard/admin` | `/adjustments`, `/audit`, `/counts`, `/counts/[id]`, `/dispatch`, `/dispatch/[id]`, `/insights`, `/members`, `/payments`, `/products`, `/products/[id]`, `/profit`, `/purchase-orders`, `/purchase-orders/[id]`, `/quotations`, `/quotations/[id]`, `/receiving`, `/receiving/[orderId]`, `/reorder`, `/reports`, `/requisitions`, `/requisitions/[id]`, `/reservations`, `/returns`, `/returns/[id]`, `/sales-orders`, `/sales-orders/[id]`, `/settings`, `/stock`, `/stock/[id]`, `/suppliers`, `/suppliers/[id]`, `/transfers`, `/transfers/[id]`, `/valuation`, `/warehouses`, `/warehouses/[id]` |
| `inventory-manager` | `/dashboard/inventory-manager` | `/adjustments`, `/counts`, `/counts/[id]`, `/insights`, `/products`, `/products/[id]`, `/reorder`, `/stock`, `/stock/[id]`, `/transfers`, `/transfers/[id]`, `/warehouses`, `/warehouses/[id]` |
| `warehouse-manager` | `/dashboard/warehouse-manager` | `/counts`, `/counts/[id]`, `/dispatch`, `/dispatch/[id]`, `/products`, `/products/[id]`, `/receiving`, `/receiving/[orderId]`, `/returns`, `/returns/[id]`, `/stock`, `/stock/[id]`, `/transfers`, `/transfers/[id]`, `/warehouses`, `/warehouses/[id]` |
| `procurement-officer` | `/dashboard/procurement-officer` | `/insights`, `/products`, `/products/[id]`, `/purchase-orders`, `/purchase-orders/[id]`, `/quotations`, `/quotations/[id]`, `/receiving`, `/receiving/[orderId]`, `/reorder`, `/requisitions`, `/requisitions/[id]`, `/returns`, `/returns/[id]`, `/stock`, `/stock/[id]`, `/suppliers`, `/suppliers/[id]` |
| `sales-manager` | `/dashboard/sales-manager` | `/dispatch`, `/dispatch/[id]`, `/products`, `/products/[id]`, `/reservations`, `/returns`, `/returns/[id]`, `/sales-orders`, `/sales-orders/[id]`, `/stock`, `/stock/[id]` |
| `finance-officer` | `/dashboard/finance-officer` | `/insights`, `/payments`, `/products`, `/products/[id]`, `/profit`, `/purchase-orders`, `/purchase-orders/[id]`, `/reports`, `/sales-orders`, `/sales-orders/[id]`, `/stock`, `/stock/[id]`, `/suppliers`, `/suppliers/[id]`, `/valuation` |
| `viewer` | `/dashboard/viewer` | `/adjustments`, `/audit`, `/counts`, `/counts/[id]`, `/dispatch`, `/dispatch/[id]`, `/insights`, `/payments`, `/products`, `/products/[id]`, `/profit`, `/purchase-orders`, `/purchase-orders/[id]`, `/quotations`, `/quotations/[id]`, `/receiving`, `/receiving/[orderId]`, `/reorder`, `/reports`, `/requisitions`, `/requisitions/[id]`, `/reservations`, `/returns`, `/returns/[id]`, `/sales-orders`, `/sales-orders/[id]`, `/stock`, `/stock/[id]`, `/suppliers`, `/suppliers/[id]`, `/transfers`, `/transfers/[id]`, `/valuation`, `/warehouses`, `/warehouses/[id]` |

**Important:** The existence of a page or navigation link is not an authorization guarantee. Enforce organization membership, active-organization scoping, role permissions and read/write restrictions in server actions and API handlers. Viewer access should remain read-only.

### Super Admin

Super Admin is separate from organization membership roles. Its pages are under `/super-admin`. The Better Auth configuration defines `isSuperAdmin` as a user additional field with `input: false`, preventing ordinary sign-up/update input from granting the privilege. Provision this flag only through a trusted administrative process.

## Application routes

Route groups such as `(home)` and `(dash)` are Next.js organizational folders; they are not included in the browser URL.

### Public and account pages

| URL | Purpose |
|---|---|
| `/` | Public landing page |
| `/register` | Account registration |
| `/login` | Sign in |
| `/forgot-password` | Request password reset |
| `/reset-password` | Reset password |
| `/invite/[token]` | Open an organization invitation |
| `/onboarding` | Organization onboarding |
| `/onboarding/create` | Create an organization |

### Shared and platform pages

| URL | Purpose |
|---|---|
| `/dashboard` | Dashboard entry |
| `/dashboard/<role>` | Role-specific dashboard home |
| `/unauthorized` | Access-denied page |
| `/suspended` | Suspended state page |
| `/super-admin` | Platform overview |
| `/super-admin/organizations` | Organization management |
| `/super-admin/organizations/[id]` | Organization details |
| `/super-admin/users` | User management |
| `/super-admin/users/[id]` | User details |
| `/super-admin/subscriptions` | Subscription management |
| `/super-admin/usage` | Platform usage |
| `/super-admin/security` | Security information |
| `/super-admin/audit` | Platform audit history |

The role-specific section routes are listed in the Roles and access table above. Some role folders include a `[section]` fallback page; that fallback does not mean every section is implemented for that role.

## API route handlers

This archive contains **86 `route.ts` API handler files** under `src/app/api/`. The route paths below are derived from those files. Dynamic segments such as `[id]`, `[token]`, `[unitId]`, `[productId]`, and `[orderId]` are path parameters.

- `/adjustments`
- `/adjustments/options`
- `/adjustments/requests`
- `/adjustments/requests/[id]`
- `/audit`
- `/auth/[...all]`
- `/billing`
- `/billing/checkout`
- `/billing/confirm`
- `/bins`
- `/bins/[id]`
- `/categories`
- `/categories/[id]`
- `/counts`
- `/counts/[id]`
- `/dispatches`
- `/dispatches/[id]`
- `/forbidden`
- `/insights`
- `/invitations/[id]`
- `/invite/[token]`
- `/join-requests`
- `/join-requests/[id]`
- `/members`
- `/members/[id]`
- `/members/roles`
- `/members/roles/[id]`
- `/organizations`
- `/overview`
- `/payments`
- `/payments/[id]/void`
- `/payments/options`
- `/products`
- `/products/[id]`
- `/products/[id]/serials`
- `/products/[id]/units`
- `/products/[id]/units/[unitId]`
- `/products/export`
- `/products/import`
- `/profit`
- `/purchase-orders`
- `/purchase-orders/[id]`
- `/purchase-orders/options`
- `/purchase-requests`
- `/purchase-requests/[id]`
- `/purchase-requests/options`
- `/quotations`
- `/quotations/[id]`
- `/quotations/compare`
- `/quotations/options`
- `/receiving`
- `/receiving/[orderId]`
- `/reorder`
- `/reports`
- `/reservations`
- `/returns`
- `/returns/[id]`
- `/returns/options`
- `/sales-orders`
- `/sales-orders/[id]`
- `/sales-orders/options`
- `/settings`
- `/settings/display`
- `/settings/logo`
- `/stock`
- `/stock/[id]`
- `/stock/options`
- `/super-admin/audit`
- `/super-admin/export`
- `/super-admin/organizations`
- `/super-admin/organizations/[id]`
- `/super-admin/overview`
- `/super-admin/security`
- `/super-admin/subscriptions`
- `/super-admin/usage`
- `/super-admin/users`
- `/super-admin/users/[id]`
- `/suppliers`
- `/suppliers/[id]`
- `/suppliers/[id]/products/[productId]`
- `/transfers`
- `/transfers/[id]`
- `/transfers/options`
- `/valuation`
- `/warehouses`
- `/warehouses/[id]`

For supported HTTP methods, request payloads, response formats and authorization rules, inspect the corresponding `route.ts` implementation. Do not assume that every route supports every HTTP method.

## Project structure

```text
inventra/
├── src/
│   ├── app/
│   │   ├── (home)/                 # Public website, auth and onboarding pages
│   │   ├── (dash)/
│   │   │   ├── dashboard/          # Role-specific organization dashboards
│   │   │   ├── super-admin/        # Platform Super Admin pages
│   │   │   ├── suspended/          # Suspended state page
│   │   │   └── unauthorized/       # Access-denied page
│   │   ├── api/                    # API route handlers
│   │   ├── layout.tsx              # Root layout
│   │   └── globals.css             # Global styles
│   ├── components/
│   │   ├── home/                   # Landing-page components
│   │   ├── authentication/         # Authentication UI
│   │   ├── onboarding/             # Onboarding UI
│   │   ├── dashboard/              # Dashboard and shared components
│   │   ├── super-admin/            # Super Admin UI
│   │   └── ui/                     # Reusable UI components
│   ├── lib/
│   │   ├── actions/                # Server actions
│   │   ├── core/                   # Core server-side helpers/services
│   │   ├── super-admin/            # Super Admin helpers
│   │   ├── auth.ts                 # Better Auth server configuration
│   │   ├── auth-client.ts          # Better Auth client
│   │   ├── prisma.ts               # Prisma client and PG adapter setup
│   │   └── dashboard-menu.ts       # Role-based dashboard navigation
│   ├── generated/prisma/           # Generated Prisma client output
│   └── proxy.ts                    # Request proxy
├── prisma7.config.ts               # Prisma 7 configuration
├── next.config.ts
├── tsconfig.json
├── vitest.config.mts
├── eslint.config.mjs
├── package.json
└── README.md
```

The `@/` import alias is configured to resolve from `src/`.

## Authentication and organization flow

- Better Auth is configured in `src/lib/auth.ts`.
- Email/password authentication is enabled and email verification is required.
- Verification and password-reset emails are sent through the email helper in `src/lib/core/email.ts`.
- `src/lib/auth-client.ts` contains the client-side auth integration.
- Organization membership roles and the user-level Super Admin flag are separate concepts.
- `src/lib/dashboard-menu.ts` defines shared role-based dashboard navigation.
- `src/proxy.ts` handles matching request paths and adds request metadata used by application logic. Review the proxy and server handlers together; proxy checks are not a substitute for server-side authorization.

## Environment variables

Create a local `.env` file in the project root. Never commit or share real secrets.

The source references or expects the following configuration keys:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string used by Prisma |
| `BETTER_AUTH_URL` | Application base URL for Better Auth |
| `BETTER_AUTH_SECRET` | Better Auth secret, if required by the deployed auth configuration |
| `NEXT_PUBLIC_BASE_URL` | Public application base URL used by application helpers |
| `SMTP_USER` | SMTP/Gmail account used to send emails |
| `SMTP_PASSWORD` | SMTP app password; do not use a normal account password |
| `STRIPE_SECRET_KEY` | Stripe secret key; current billing implementation expects test mode |
| `DIRECT_URL` | Present in the supplied `.env`; verify whether your deployment workflow needs it |

Example template:

```dotenv
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public"
BETTER_AUTH_URL="http://localhost:3000"
BETTER_AUTH_SECRET="replace-with-a-long-random-secret"
NEXT_PUBLIC_BASE_URL="http://localhost:3000"
SMTP_USER="your-email@example.com"
SMTP_PASSWORD="your-smtp-app-password"
STRIPE_SECRET_KEY="sk_test_replace_with_your_test_key"
```

Use your own database credentials, strong auth secret, SMTP app password and Stripe test key. Do not paste secrets into source files or commit them.

## Getting started

### Prerequisites

- Node.js compatible with the installed Next.js 16 version
- npm
- PostgreSQL
- The project's matching Prisma schema and migration history
- SMTP credentials for email verification and password-reset flows
- Stripe test credentials if testing billing

### Install dependencies

```bash
npm install
```

### Configure environment

Create `.env` in the project root using the variable template above.

### Resolve source blockers

Before starting the app:

1. Resolve the merge-conflict markers in the eleven files listed in [Current archive limitations](#current-archive-limitations).
2. Restore the canonical `prisma/schema.prisma` and `prisma/migrations/` from the project repository/team.
3. Confirm that the generated Prisma client matches that schema.

### Database setup

Once the correct schema and migrations are restored, follow the team's migration workflow. For a development database with committed migrations, the normal command is:

```bash
npx prisma migrate dev
```

If client generation is needed after restoring the schema:

```bash
npx prisma generate
```

The Prisma configuration currently points to `prisma/schema.prisma` and `prisma/migrations/`. Do not invent a replacement schema based only on application imports.

### Run locally

```bash
npm run dev
```

Open `http://localhost:3000`.

### Production

```bash
npm run build
npm run start
```

Do not deploy until the schema, migrations, build, tenant isolation, authorization, email and billing flows have been verified.

## Database and Prisma

- PostgreSQL access is initialized in `src/lib/prisma.ts` using `@prisma/adapter-pg`.
- Prisma configuration is in `prisma7.config.ts`.
- The uploaded archive does **not** contain `prisma/schema.prisma` or a `prisma/migrations/` directory.
- `src/generated/prisma/` is generated client output, not a replacement for the canonical schema and migration history.
- Restore the schema and migrations from the same project revision as the application code before database setup.

## Scripts and verification

Available `package.json` scripts:

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest |
| `npm run test:coverage` | Run Vitest with coverage |

TypeScript can also be checked with:

```bash
npx tsc --noEmit
```

Recommended checks after resolving the source blockers and restoring Prisma files:

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
```

No claim is made here that these checks pass for this uploaded archive.

## Important implementation and security notes

- **Tenant isolation:** Scope every organization-owned database read and write to the active organization on the server.
- **Authorization:** Enforce role and permission checks inside API handlers and server actions. Hiding a menu item is not security.
- **Viewer:** Ensure all mutation endpoints reject Viewer access.
- **Super Admin:** Keep platform-level privileges separate from organization roles. Never allow public forms to set the Super Admin flag.
- **Stock integrity:** Test concurrent reservations, overselling prevention, partial receiving/fulfilment, backorders, transfers and damaged/quarantined stock.
- **Financial correctness:** Verify valuation, returns, payment totals, rounding and profit calculations using known test cases.
- **Auditability:** Confirm that sensitive inventory, membership, billing and administrative actions are recorded.
- **UI quality:** Test loading, empty, error, validation and confirmation states, plus mobile and desktop layouts.
- **Secrets:** Keep `.env`, database URLs, SMTP passwords and API keys out of Git and public issue trackers.
- **Billing:** Use Stripe test credentials until the integration and business model have been reviewed for production.

## Current archive limitations

### Files containing merge-conflict markers

The following **11 files** contain literal conflict-marker lines in this archive:

```text
src/app/globals.css
src/app/layout.tsx
src/components/authentication/AuthLayout.tsx
src/components/dashboard/DashboardShell.tsx
src/components/dashboard/dispatch/PackButton.tsx
src/components/dashboard/home/ActivityChart.tsx
src/components/dashboard/SidebarContent.tsx
src/components/ui/Pill.tsx
src/components/ui/ThemeToggle.tsx
src/lib/organization.ts
src/lib/theme.ts
```

These markers must be resolved by comparing the intended versions of each code block. Removing the marker strings alone may leave duplicated, incomplete or incompatible code.

### Missing Prisma source

```text
prisma/schema.prisma
prisma/migrations/
```

Neither the schema nor migration directory is present in the uploaded archive. Restore both from the canonical project source before running Prisma commands.

### Credential hygiene

The uploaded ZIP included a `.env` file. The updated ZIP intentionally excludes `.env` so that private credentials are not redistributed. If those credentials have been exposed outside a trusted environment, rotate them.
