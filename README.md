# Inventra

Inventra is a multi-tenant inventory management SaaS for retailers, distributors, wholesalers, and businesses that manage products, stock, suppliers, purchasing, sales, warehouses, and finance.

**Multi-tenant** means multiple organizations use the same application while each organization's data is isolated from the others.

> **Repository note:** This README describes the source code in the supplied project archive. The archive contains the Prisma configuration and generated-client import, but does not contain `prisma/schema.prisma` or `prisma/migrations/`. Those files are required to create or migrate the database and should be restored from the team's source repository before running Prisma migrations.

## Contents

- [Technology stack](#technology-stack)
- [Roles and access](#roles-and-access)
- [Application routes](#application-routes)
- [API routes](#api-routes)
- [Project structure](#project-structure)
- [Authentication and organization flow](#authentication-and-organization-flow)
- [Business modules](#business-modules)
- [Environment variables](#environment-variables)
- [Run locally](#run-locally)
- [Database and Prisma](#database-and-prisma)
- [Development checks](#development-checks)
- [Security and development notes](#security-and-development-notes)

## Technology stack

| Technology | Purpose |
|---|---|
| Next.js 16 App Router | Application routes, layouts, server rendering and route handlers |
| React 19 | User interface |
| TypeScript | Static typing |
| Tailwind CSS 4 | Styling |
| HeroUI 3 | UI components |
| Motion | UI animation |
| Lenis | Smooth scrolling |
| lucide-react / react-icons | Icons |
| Better Auth | Authentication, sessions, email verification and password reset |
| Prisma 7 | Database access and schema tooling |
| PostgreSQL | Relational database |
| `@prisma/adapter-pg` | PostgreSQL adapter for Prisma |
| Stripe | Billing integration |
| Nodemailer | Transactional email delivery |

## Roles and access

The dashboard has a separate route namespace for each organization-member role. Role labels and the shared navigation/access list are defined in `src/lib/dashboard-menu.ts`.

| Role | Dashboard base path | Main areas exposed in navigation |
|---|---|---|
| Owner | `/dashboard/owner` | All operational areas, members, audit history, billing and settings |
| Admin | `/dashboard/admin` | All operational areas, members, audit history and settings |
| Inventory Manager | `/dashboard/inventory-manager` | Products, stock, adjustments, reorder, warehouses and transfers |
| Warehouse Manager | `/dashboard/warehouse-manager` | Products, stock, warehouses, transfers, receiving and dispatch |
| Procurement Officer | `/dashboard/procurement-officer` | Products, stock, reorder, suppliers, purchase requests, quotations, purchase orders and receiving |
| Sales Manager | `/dashboard/sales-manager` | Products, stock, sales orders, reservations and dispatch |
| Finance Officer | `/dashboard/finance-officer` | Products, stock, suppliers, purchase orders, sales orders, valuation, profit, payments and reports |
| Viewer | `/dashboard/viewer` | Read-oriented access to operational areas and audit history |

The navigation list is not a replacement for backend authorization. Every data-changing operation must enforce permissions on the server. The Viewer role is intended for viewing; server-side mutation checks remain essential.

A user-level `isSuperAdmin` field is configured in Better Auth as a non-input additional field, defaulting to `false`. It is separate from the organization-member roles above.

## Application routes

The route groups `(home)` and `(dash)` are Next.js route groups; their names do not appear in the URL.

### Public and account routes

| URL | Purpose |
|---|---|
| `/` | Public landing page |
| `/register` | Account registration |
| `/login` | Sign in |
| `/forgot-password` | Request a password reset |
| `/reset-password` | Set a new password |
| `/invite/[token]` | Open an organization invitation |
| `/onboarding` | Choose an organization onboarding path |
| `/onboarding/create` | Create an organization |

### Shared dashboard routes

| URL | Purpose |
|---|---|
| `/dashboard` | Dashboard entry/role routing |
| `/dashboard/[role]` | Role-specific dashboard home |
| `/dashboard/unauthorized` | Access-denied page |

### Role dashboard sections

The following section routes are present in the role-specific App Router folders. A section is available to a role only when permitted by the menu/access configuration and the server-side checks.

| Section URL suffix | Purpose |
|---|---|
| `products` | Product catalogue and product details |
| `stock` | Stock overview and stock details |
| `adjustments` | Stock corrections and adjustment history |
| `reorder` | Items requiring replenishment |
| `warehouses` | Warehouse management |
| `transfers` | Inter-warehouse stock transfers and transfer details |
| `receiving` | Receiving against purchase orders |
| `dispatch` | Dispatch workflow and dispatch details |
| `suppliers` | Supplier records and supplier details |
| `requisitions` | Purchase requests and request details |
| `quotations` | Supplier quotations and comparison |
| `purchase-orders` | Purchase orders and order details |
| `sales-orders` | Sales orders and order details |
| `reservations` | Stock reservations for sales |
| `valuation` | Inventory valuation |
| `profit` | Cost and profit information |
| `payments` | Supplier payments |
| `reports` | Operational and financial reports |
| `members` | Organization members and roles |
| `audit` | Audit history |
| `billing` | Organization plan and billing (Owner) |
| `settings` | Organization settings |

Not every role has every section. For exact role-to-section access, see `src/lib/dashboard-menu.ts`. Dynamic `[section]` pages also exist as role-level fallback routes; their presence does not by itself mean every feature is fully implemented.

## API routes

API route handlers are under `src/app/api/`.

| Endpoint | Purpose |
|---|---|
| `/api/auth/[...all]` | Better Auth endpoints |
| `/api/organizations` | Organization operations |
| `/api/members`, `/api/members/[id]` | Organization member operations |
| `/api/invitations/[id]`, `/api/invite/[token]` | Invitation operations |
| `/api/join-requests`, `/api/join-requests/[id]` | Organization join requests |
| `/api/overview` | Dashboard overview data |
| `/api/products`, `/api/products/[id]` | Product operations |
| `/api/categories`, `/api/categories/[id]` | Product categories |
| `/api/warehouses`, `/api/warehouses/[id]` | Warehouse operations |
| `/api/stock`, `/api/stock/[id]`, `/api/stock/options` | Stock data and options |
| `/api/adjustments`, `/api/adjustments/options` | Stock adjustments |
| `/api/suppliers`, `/api/suppliers/[id]` | Supplier operations |
| `/api/suppliers/[id]/products/[productId]` | Supplier-product pricing |
| `/api/purchase-requests`, `/api/purchase-requests/[id]`, `/api/purchase-requests/options` | Purchase requests |
| `/api/quotations`, `/api/quotations/[id]`, `/api/quotations/options`, `/api/quotations/compare` | Supplier quotations and comparison |
| `/api/purchase-orders`, `/api/purchase-orders/[id]`, `/api/purchase-orders/options` | Purchase orders |
| `/api/receiving`, `/api/receiving/[orderId]` | Receiving workflow |
| `/api/transfers`, `/api/transfers/[id]`, `/api/transfers/options` | Warehouse transfers |
| `/api/sales-orders`, `/api/sales-orders/[id]`, `/api/sales-orders/options` | Sales orders |
| `/api/reservations` | Stock reservations |
| `/api/dispatches`, `/api/dispatches/[id]` | Dispatch operations |
| `/api/reorder` | Reorder information |
| `/api/valuation` | Inventory valuation data |
| `/api/profit` | Profit data |
| `/api/payments`, `/api/payments/[id]/void`, `/api/payments/options` | Supplier payment operations |
| `/api/billing`, `/api/billing/checkout`, `/api/billing/confirm` | Billing and checkout |
| `/api/reports` | Reports |
| `/api/audit` | Audit records |
| `/api/settings` | Organization settings |

The endpoint list documents route-handler locations. Check each handler's implementation and authorization before relying on a particular operation in production.

## Project structure

```text
inventra/
├── public/                         # Static assets
├── prisma/                         # Expected Prisma schema and migrations
├── prisma7.config.ts               # Prisma 7 configuration
├── next.config.ts                  # Next.js configuration
├── package.json                    # Scripts and dependencies
├── AGENTS.md                       # Project-specific coding guidance
└── src/
    ├── app/
    │   ├── layout.tsx              # Root layout
    │   ├── globals.css             # Global styles and design tokens
    │   ├── (home)/                 # Public, authentication and onboarding pages
    │   ├── (dash)/dashboard/       # Dashboard and role-specific pages
    │   └── api/                    # Next.js route handlers
    ├── components/
    │   ├── authentication/         # Authentication UI
    │   ├── dashboard/              # Dashboard UI and shared navigation
    │   ├── home/                   # Landing page UI
    │   ├── onboarding/             # Organization onboarding UI
    │   └── ui/                     # Shared UI components
    ├── generated/prisma/            # Generated Prisma client (generated locally)
    └── lib/
        ├── actions/                 # Server actions used by application forms
        ├── core/                    # Server-side business/data-access functions
        ├── auth.ts                  # Better Auth server configuration
        ├── auth-client.ts           # Better Auth browser client
        ├── dashboard-menu.ts        # Role labels, route paths and menu permissions
        ├── prisma.ts                # Prisma client and PostgreSQL adapter
        ├── validation.ts            # Shared validation
        └── ...                      # Domain rules and shared helpers
```

### Server-side code organization

- `src/app/api/` contains HTTP route handlers.
- `src/lib/actions/` contains server actions called by application UI.
- `src/lib/core/` contains server-side domain operations and data access.
- `src/lib/auth.ts` configures Better Auth.
- `src/lib/core/session.ts` contains session-related helpers.
- `src/lib/prisma.ts` creates the Prisma client using `PrismaPg` and `DATABASE_URL`.
- `src/lib/dashboard-menu.ts` is the central dashboard navigation and role-to-section mapping.

## Authentication and organization flow

The code configures Better Auth with:

- Email and password sign-in.
- Required email verification.
- Verification email sent during registration and again when a user attempts to sign in without completing verification.
- Password reset email flow.
- Session revocation on password reset.
- Optional phone field.
- `isSuperAdmin` defaults to `false` and is not accepted as a user-controlled sign-up/update input.

The public application includes registration, login, forgot-password, reset-password, invitation, and onboarding routes. Organization membership and invitations are represented by dedicated API routes and server-side modules.

## Business modules

The repository contains route handlers, role dashboard pages, server actions, and core modules for these areas:

- **Products and categories:** product catalogue, product detail, and category operations.
- **Stock and adjustments:** stock views, stock detail, stock options, and adjustment operations.
- **Warehouses and transfers:** warehouse operations and inter-warehouse transfer workflows.
- **Suppliers and procurement:** suppliers, supplier-product pricing, purchase requests, quotations, quotation comparison, purchase orders, and receiving.
- **Sales and fulfillment:** sales orders, reservations, dispatches.
- **Finance:** valuation, profit, payments, billing, and reports.
- **Organization administration:** members, invitations, join requests, settings, and audit history.

The existence of a route or module is not a guarantee that every workflow is complete. Confirm the relevant UI, server action, core logic, database model, and authorization checks before marking a requirement complete.

## Environment variables

Create a local `.env` file in the project root. Never commit it or share real secret values.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string used by the application and Prisma configuration |
| `DIRECT_URL` | Optional/direct database connection value; confirm current usage before relying on it |
| `BETTER_AUTH_SECRET` | Secret used by Better Auth |
| `BETTER_AUTH_URL` | Base URL of the application for authentication |
| `NEXT_PUBLIC_BASE_URL` | Public application base URL used by internal server-side requests |

For local development, the application commonly runs at `http://localhost:3000`, so the URL variables should match that origin.

## Run locally

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create `.env` and set the variables listed above using your own development database and secret values.

### 3. Restore Prisma schema and migrations

The supplied archive does not include `prisma/schema.prisma` or `prisma/migrations/`. Restore these from the project's source repository before running database commands.

### 4. Generate the Prisma client and apply migrations

Once the schema and migrations are present:

```bash
npx prisma generate
npx prisma migrate dev
```

For an environment where committed migrations should be applied without creating new ones, use:

```bash
npx prisma migrate deploy
```

### 5. Start the development server

```bash
npm run dev
```

Open `http://localhost:3000`.

## Database and Prisma

Prisma is configured in `prisma7.config.ts` with:

- Schema location: `prisma/schema.prisma`
- Migration location: `prisma/migrations`
- Datasource URL: `DATABASE_URL`

The application imports its generated client from `src/generated/prisma/client`. Run `npx prisma generate` after restoring the schema and whenever the schema changes.

To create a migration after editing the schema:

```bash
npx prisma migrate dev --name describe_your_change
npx prisma generate
```

Commit migration files with the code change so the rest of the team can apply the same database changes.

## Development checks

Available package scripts:

```bash
npm run dev
npm run build
npm run start
npm run lint
```

The project uses TypeScript. A standalone type check can be run with:

```bash
npx tsc --noEmit
```

Recommended checks before pushing:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

## Security and development notes

1. Enforce organization/tenant scoping in server-side database queries. Do not rely on frontend filtering.
2. Check the active user's role and permission on the server for every read or mutation that requires access control.
3. Never allow a user to grant themselves `isSuperAdmin` through a public form or request.
4. Keep `.env`, credentials, tokens, and real customer data out of Git.
5. Treat route presence as evidence of a route, not proof that its complete business workflow is production-ready.
6. Review `AGENTS.md` before making code changes; it contains project-specific conventions and safety rules.

## Further reading

- `AGENTS.md` — project coding conventions and product rules.
- `src/lib/dashboard-menu.ts` — role labels and dashboard navigation permissions.
- `src/lib/auth.ts` — Better Auth configuration.
- `src/lib/prisma.ts` and `prisma7.config.ts` — database client and Prisma configuration.
