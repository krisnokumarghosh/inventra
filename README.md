# Inventra

**Inventra** (the product requirements also refer to it as **StockPilot 360**) is a multi-tenant inventory-management SaaS application for retailers, wholesalers, distributors, and businesses that manage products, stock, purchasing, sales, warehouses, and finance.

In a multi-tenant application, multiple organizations use the same platform while each organization's records must remain isolated from the others.

> **Repository status / setup blocker:** This source archive does **not** include `prisma/schema.prisma` or `prisma/migrations/`, although `prisma7.config.ts` points to those paths and the application imports a generated Prisma client. Restore the matching schema and migrations from the team's source repository before attempting Prisma generation, migration, or a complete database-backed setup. The generated client folder in this archive is not a substitute for the schema.

## Contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [Roles and access](#roles-and-access)
- [Application pages](#application-pages)
- [API route handlers](#api-route-handlers)
- [Project structure](#project-structure)
- [Authentication and organization flow](#authentication-and-organization-flow)
- [Environment variables](#environment-variables)
- [Getting started](#getting-started)
- [Database and Prisma](#database-and-prisma)
- [Available scripts and checks](#available-scripts-and-checks)
- [Important implementation notes](#important-implementation-notes)
- [Security notes](#security-notes)

## Features

The repository contains UI routes and API handlers for the following areas. A route or screen being present does not, by itself, guarantee that every end-to-end workflow has been tested or is production-ready.

| Area | Included application areas |
|---|---|
| Accounts | Registration, login, email verification, password reset |
| Organizations | Organization onboarding, invitations, join requests, membership and role management |
| Products | Product catalogue, categories, product details, units/serials, CSV import and export |
| Inventory | Stock overview/details, stock adjustments and adjustment requests, cycle counts, reorder |
| Warehouses | Warehouses, bins, stock transfers, receiving and dispatch |
| Procurement | Suppliers, purchase requests/requisitions, quotations and comparison, purchase orders, receiving |
| Sales | Sales orders, reservations, dispatch, returns |
| Finance | Inventory valuation, profit, supplier payments, reports |
| Insights and administration | Inventory insights, audit history, organization settings, billing |
| Platform administration | Super Admin overview, organizations, users, subscriptions, usage, security, audit and exports |
| User experience | Public landing page, responsive dashboard layouts, light/dark theme support |

### Billing and demo limitations

- The Stripe integration explicitly accepts **test-mode secret keys only** (`sk_test_...`). Do not use this project configuration to process live payments.
- The billing code describes plans as one-time payments that do not expire. Confirm the intended commercial model before production use.
- Landing-page figures, products, and testimonials are sample content.
- The newsletter UI should not be assumed to deliver subscriptions unless a working backend integration is added and verified.

## Technology stack

| Technology | Purpose |
|---|---|
| Next.js 16 App Router | Routing, layouts, server rendering and API route handlers |
| React 19 | UI |
| TypeScript | Application language and static typing |
| Tailwind CSS 4 | Styling |
| HeroUI 3 | UI components |
| Motion | UI animation |
| Lenis | Smooth scrolling |
| lucide-react, react-icons | Icons |
| Better Auth | Authentication, sessions, email verification and password reset |
| Prisma 7 | ORM and database access |
| PostgreSQL | Relational database |
| `@prisma/adapter-pg` | PostgreSQL driver adapter for Prisma |
| Stripe | Test-mode plan checkout |
| Nodemailer | Email delivery through Gmail SMTP |
| Vitest | Unit testing |
| ESLint | Linting |

## Roles and access

Organization membership roles are defined in the application as:

1. Owner
2. Admin
3. Inventory Manager
4. Warehouse Manager
5. Procurement Officer
6. Sales Manager
7. Finance Officer
8. Viewer

The shared navigation and role-to-section mapping are maintained in `src/lib/dashboard-menu.ts`. The menu is a UI/navigation rule, **not a replacement for server-side authorization**. API handlers and server-side operations must enforce permissions independently.

| Role | Dashboard base URL | Main access areas from the shared menu |
|---|---|---|
| Owner | `/dashboard/owner` | All operational sections, members, audit, billing and settings |
| Admin | `/dashboard/admin` | All operational sections, members, audit and settings |
| Inventory Manager | `/dashboard/inventory-manager` | Products, stock, adjustments, reorder, cycle counts, insights, warehouses and transfers |
| Warehouse Manager | `/dashboard/warehouse-manager` | Products, stock, cycle counts, warehouses, transfers, receiving, dispatch and returns |
| Procurement Officer | `/dashboard/procurement-officer` | Products, stock, reorder, insights, receiving, suppliers, purchase requests, quotations, purchase orders and returns |
| Sales Manager | `/dashboard/sales-manager` | Products, stock, dispatch, sales orders, reservations and returns |
| Finance Officer | `/dashboard/finance-officer` | Products, stock, insights, suppliers, purchase orders, sales orders, valuation, profit, payments and reports |
| Viewer | `/dashboard/viewer` | Read-oriented access to the operational sections and audit history |

Custom-role visibility is also supported in the menu logic. A custom role is based on a membership role and can hide sections; do not infer additional permissions from a hidden or visible navigation item.

### Super Admin

Super Admin is separate from organization membership roles. The authentication configuration defines a user-level `isSuperAdmin` additional field with `input: false`, so a normal sign-up/update form cannot grant the privilege. Super Admin pages are under `/super-admin`. The account flag must be provisioned securely by an authorized database/admin process.

## Application pages

Next.js route groups such as `(home)` and `(dash)` are organizational folders and do not appear in the browser URL.

### Public and account pages

| URL | Purpose |
|---|---|
| `/` | Public landing page |
| `/register` | Create an account |
| `/login` | Sign in |
| `/forgot-password` | Request a password reset |
| `/reset-password` | Set a new password |
| `/invite/[token]` | Open an organization invitation |
| `/onboarding` | Choose an organization onboarding path |
| `/onboarding/create` | Create an organization |

### Shared dashboard pages

| URL | Purpose |
|---|---|
| `/dashboard` | Dashboard entry and role-based routing |
| `/dashboard/owner`, `/dashboard/admin`, `/dashboard/inventory-manager`, `/dashboard/warehouse-manager`, `/dashboard/procurement-officer`, `/dashboard/sales-manager`, `/dashboard/finance-officer`, `/dashboard/viewer` | Role-specific dashboard home |
| `/unauthorized` | Access-denied page |
| `/suspended` | Suspended-account/organization page |

### Organization dashboard sections

Each role has its own route folder under `/dashboard/<role>/`. The shared section names used by the navigation include:

| Section URL suffix | Purpose |
|---|---|
| `products` | Product catalogue and product details |
| `stock` | Stock overview and stock details |
| `adjustments` | Stock adjustments and adjustment requests |
| `counts` | Cycle counts and count details |
| `reorder` | Replenishment list |
| `insights` | Inventory insights |
| `warehouses` | Warehouse list and warehouse details |
| `transfers` | Warehouse transfers and transfer details |
| `receiving` | Purchase-order receiving |
| `dispatch` | Order dispatch |
| `suppliers` | Supplier list and supplier details |
| `requisitions` | Purchase requests and request details |
| `quotations` | Supplier quotations and comparison |
| `purchase-orders` | Purchase orders and order details |
| `sales-orders` | Sales orders and order details |
| `reservations` | Reserved stock |
| `returns` | Sales/purchase returns and return details |
| `valuation` | Inventory valuation |
| `profit` | Cost and profit |
| `payments` | Supplier payments |
| `reports` | Reports |
| `members` | Organization members and roles |
| `audit` | Audit history |
| `billing` | Organization plan and billing (Owner) |
| `settings` | Organization settings |

Not every role has every section. Use `src/lib/dashboard-menu.ts` as the source of truth for the shared navigation mapping. Some role folders also contain `[section]` fallback pages; a fallback route does not mean every possible section is implemented for that role.

### Super Admin pages

| URL | Purpose |
|---|---|
| `/super-admin` | Platform overview |
| `/super-admin/organizations` | Organization management |
| `/super-admin/organizations/[id]` | Organization details |
| `/super-admin/users` | User management |
| `/super-admin/users/[id]` | User details |
| `/super-admin/subscriptions` | Subscription management |
| `/super-admin/usage` | Platform usage |
| `/super-admin/security` | Security information |
| `/super-admin/audit` | Platform audit history |

## API route handlers

API handlers are implemented under `src/app/api/`. Dynamic segments such as `[id]`, `[token]`, and `[orderId]` represent path parameters.

| API path | Responsibility |
|---|---|
| `/api/auth/[...all]` | Better Auth endpoints |
| `/api/organizations` | Organization operations |
| `/api/members`, `/api/members/[id]`, `/api/members/roles`, `/api/members/roles/[id]` | Members and custom roles |
| `/api/invitations/[id]`, `/api/invite/[token]` | Invitation management and acceptance |
| `/api/join-requests`, `/api/join-requests/[id]` | Organization join requests |
| `/api/overview` | Dashboard overview data |
| `/api/products`, `/api/products/[id]` | Product operations |
| `/api/products/import`, `/api/products/export` | Product CSV import/export |
| `/api/products/[id]/serials` | Product serials |
| `/api/products/[id]/units`, `/api/products/[id]/units/[unitId]` | Product units |
| `/api/categories`, `/api/categories/[id]` | Product categories |
| `/api/warehouses`, `/api/warehouses/[id]` | Warehouses |
| `/api/bins`, `/api/bins/[id]` | Warehouse bins |
| `/api/stock`, `/api/stock/[id]`, `/api/stock/options` | Stock data and options |
| `/api/adjustments`, `/api/adjustments/options` | Stock adjustments |
| `/api/adjustments/requests`, `/api/adjustments/requests/[id]` | Adjustment requests |
| `/api/counts`, `/api/counts/[id]` | Cycle counts |
| `/api/reorder` | Reorder data |
| `/api/transfers`, `/api/transfers/[id]`, `/api/transfers/options` | Warehouse transfers |
| `/api/receiving`, `/api/receiving/[orderId]` | Purchase receiving |
| `/api/dispatches`, `/api/dispatches/[id]` | Dispatch |
| `/api/suppliers`, `/api/suppliers/[id]` | Suppliers |
| `/api/suppliers/[id]/products/[productId]` | Supplier-product pricing |
| `/api/purchase-requests`, `/api/purchase-requests/[id]`, `/api/purchase-requests/options` | Purchase requests |
| `/api/quotations`, `/api/quotations/[id]`, `/api/quotations/options`, `/api/quotations/compare` | Quotations and comparison |
| `/api/purchase-orders`, `/api/purchase-orders/[id]`, `/api/purchase-orders/options` | Purchase orders |
| `/api/sales-orders`, `/api/sales-orders/[id]`, `/api/sales-orders/options` | Sales orders |
| `/api/reservations` | Stock reservations |
| `/api/returns`, `/api/returns/[id]`, `/api/returns/options` | Returns |
| `/api/valuation` | Inventory valuation |
| `/api/profit` | Profit information |
| `/api/payments`, `/api/payments/[id]/void`, `/api/payments/options` | Supplier payments |
| `/api/reports` | Reports |
| `/api/insights` | Inventory insights |
| `/api/audit` | Organization audit history |
| `/api/settings`, `/api/settings/display`, `/api/settings/logo` | Organization and display settings |
| `/api/billing`, `/api/billing/checkout`, `/api/billing/confirm` | Plan and checkout operations |
| `/api/super-admin/overview` | Platform overview data |
| `/api/super-admin/organizations`, `/api/super-admin/organizations/[id]` | Platform organization management |
| `/api/super-admin/users`, `/api/super-admin/users/[id]` | Platform user management |
| `/api/super-admin/subscriptions` | Platform subscription data |
| `/api/super-admin/usage` | Platform usage data |
| `/api/super-admin/security` | Platform security data |
| `/api/super-admin/audit` | Platform audit data |
| `/api/super-admin/export` | Platform data export |
| `/api/forbidden` | Forbidden response handler |

For exact HTTP methods, request bodies, response shapes and permission requirements, inspect the corresponding `route.ts` file. Do not assume that every endpoint accepts every HTTP method.

## Project structure

```text
inventra/
├── src/
│   ├── app/
│   │   ├── (home)/                 # Public website and account/onboarding pages
│   │   ├── (dash)/
│   │   │   ├── dashboard/          # Role-specific organization dashboards
│   │   │   ├── super-admin/        # Platform Super Admin pages
│   │   │   ├── suspended/          # Suspended state page
│   │   │   └── unauthorized/       # Access-denied page
│   │   ├── api/                    # Next.js API route handlers
│   │   ├── layout.tsx              # Root layout
│   │   ├── globals.css             # Global styles/design tokens
│   │   ├── error.tsx               # Route error boundary
│   │   ├── global-error.tsx        # Global error boundary
│   │   └── not-found.tsx           # Not-found page
│   ├── components/
│   │   ├── home/                   # Landing-page sections
│   │   ├── authentication/         # Authentication UI
│   │   ├── onboarding/             # Organization onboarding UI
│   │   ├── dashboard/              # Shared and role-specific dashboard UI
│   │   ├── super-admin/            # Super Admin UI
│   │   └── ui/                     # Reusable UI components
│   ├── lib/
│   │   ├── actions/                # Server actions
│   │   ├── core/                   # Server-side services and data access
│   │   ├── super-admin/            # Super Admin helpers
│   │   ├── auth.ts                 # Better Auth server configuration
│   │   ├── auth-client.ts          # Better Auth client
│   │   ├── prisma.ts               # Prisma client/adapter initialization
│   │   └── dashboard-menu.ts       # Role navigation/access mapping
│   ├── generated/prisma/           # Generated Prisma client in this archive
│   └── proxy.ts                    # Request proxy for API/dashboard paths
├── prisma7.config.ts               # Prisma 7 schema/migration configuration
├── next.config.ts
├── tsconfig.json
├── vitest.config.mts
├── eslint.config.mjs
├── package.json
└── README.md
```

The `@/` import alias points to `src/`.

## Authentication and organization flow

- Better Auth is configured in `src/lib/auth.ts`.
- Email/password authentication is enabled.
- New accounts require email verification.
- Password-reset links and verification links are configured to expire after one hour.
- Email delivery is implemented in `src/lib/core/email.ts` using Gmail SMTP and Nodemailer.
- Organization membership roles are distinct from the user-level Super Admin flag.
- The dashboard menu mapping is centralized in `src/lib/dashboard-menu.ts`.
- `src/proxy.ts` applies to `/api/:path*` and `/dashboard/:path*`, and adds request path/method headers used by custom-role checks. It also rejects API request bodies containing NUL characters.

## Environment variables

Create a local `.env` file in the repository root. Never share real credentials or commit `.env` to Git.

| Variable | Required for | Description |
|---|---|---|
| `DATABASE_URL` | Database | PostgreSQL connection string used by the Prisma adapter |
| `BETTER_AUTH_SECRET` | Authentication | Strong, private secret used by Better Auth |
| `BETTER_AUTH_URL` | Authentication | Base URL of the application used by the auth client |
| `NEXT_PUBLIC_BASE_URL` | Application/API | Public application base URL used by server-side helpers and API calls |
| `SMTP_USER` | Email | Gmail account used to send verification and password-reset emails |
| `SMTP_PASSWORD` | Email | Gmail app password; do not use your normal Gmail password |
| `STRIPE_SECRET_KEY` | Billing | Stripe **test-mode** secret key beginning with `sk_test_` |
| `DIRECT_URL` | Optional / verify with team | Present in the supplied `.env`, but no direct application reference was found in the inspected source files. Confirm whether your deployment/database workflow needs it. |

Example template (replace placeholders with your own values):

```dotenv
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public"
BETTER_AUTH_SECRET="replace-with-a-long-random-secret"
BETTER_AUTH_URL="http://localhost:3000"
NEXT_PUBLIC_BASE_URL="http://localhost:3000"
SMTP_USER="your-gmail-address"
SMTP_PASSWORD="your-gmail-app-password"
STRIPE_SECRET_KEY="sk_test_replace_with_your_test_key"
```

Generate a strong secret rather than copying the example value. Keep all secrets out of screenshots, commits, issue trackers and chat messages.

## Getting started

### Prerequisites

- Node.js version compatible with the installed Next.js 16 release.
- npm.
- PostgreSQL database.
- Access to the team's matching Prisma schema and migration files.
- Gmail SMTP app password if you need email verification/reset flows.
- Stripe test account/key if you need to test billing.

### Installation

```bash
git clone <repository-url>
cd inventra
npm install
```

### Configure environment

Create `.env` in the project root and fill in the variables listed above.

### Restore Prisma source files before database setup

The supplied archive is missing `prisma/schema.prisma` and `prisma/migrations/`. Obtain the correct versions from the team/repository. Do not create a new schema from guesswork: it must match the models and enums used throughout this application and the generated Prisma client.

Once the correct schema is restored, use the team's documented migration workflow. For a development database with committed migrations, the usual Prisma command is:

```bash
npx prisma migrate dev
```

If the team explicitly requires client generation, run:

```bash
npx prisma generate
```

The Prisma 7 configuration is in `prisma7.config.ts` and expects the schema at `prisma/schema.prisma` and migrations at `prisma/migrations/`.

### Run the application

```bash
npm run dev
```

Open `http://localhost:3000`.

### Production

```bash
npm run build
npm run start
```

Do not deploy until the missing schema/migrations are restored and the database, email, authentication, authorization, and billing flows have been verified in the target environment.

## Database and Prisma

- PostgreSQL is accessed through `@prisma/adapter-pg`.
- Prisma client initialization is in `src/lib/prisma.ts`.
- Prisma configuration is in `prisma7.config.ts`.
- The current archive does not include the Prisma schema or migration history. Database setup and schema changes therefore cannot be completed from this archive alone.
- `src/generated/prisma/` is generated output and should be regenerated from the team's canonical schema rather than edited manually.

## Available scripts and checks

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest unit tests |
| `npm run test:coverage` | Run unit tests with coverage |
| `npx tsc --noEmit` | Run TypeScript type checking |

The Vitest configuration includes tests under `tests/unit/**/*.test.ts`. The coverage configuration sets general statement/branch thresholds and stricter thresholds for selected financial and access-control utility modules. Run the checks locally; this README does not claim that they have passed for this archive.

Recommended pre-merge checks:

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
```

## Important implementation notes

- **Tenant isolation:** Every organization-scoped read/write must be scoped to the active organization on the server. A client-side filter is not a security boundary.
- **Authorization:** Enforce permissions in server actions and API handlers, not only by hiding dashboard links.
- **Viewer role:** Treat Viewer as read-only; verify that all mutation endpoints reject Viewer access.
- **Super Admin:** Keep platform-level privileges separate from organization membership. Never allow public forms to set the Super Admin flag.
- **Stock integrity:** Verify reservation concurrency, overselling prevention, partial receiving/fulfilment, backorders, stock transfers, and expired/damaged/quarantined stock handling.
- **Financial correctness:** Test valuation, cost of goods sold, returns, rounding, and profit calculations against known examples.
- **Auditability:** Verify that sensitive stock, membership, billing and administrative actions are recorded correctly.
- **UI states:** Data screens should be checked for loading, empty, error, validation and confirmation states, as well as mobile/desktop layouts.
- **Accessibility:** Keep keyboard focus visible, controls labelled, and animations respectful of reduced-motion preferences.

## Security notes

- Do not commit `.env`, credentials, API keys, SMTP passwords, database URLs, or real customer data.
- The project `.gitignore` ignores `.env*` and `src/generated/prisma/`. The generated client is included in this supplied archive, but generated output should not replace the canonical schema/migrations.
- The uploaded archive contained a `.env` file even though it is ignored by Git. For safety, the downloadable updated archive excludes that `.env` file. If its credentials were ever committed or shared publicly, rotate them.
- Use Stripe test keys only with the current billing implementation.
- Review tenant isolation, role permissions, rate limiting, logging, error handling and data retention before production release.
