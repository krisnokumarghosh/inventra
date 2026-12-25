<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Inventra

Inventra (PRD name: StockPilot 360) is a multi-tenant SaaS inventory platform for retailers, distributors, wholesalers, and businesses with several warehouses. It covers inventory, procurement, sales, warehouses, suppliers, finance, and inventory intelligence.

The full requirements are in `PRD.md`, which is gitignored and may not exist in your checkout. The rules below summarise what code must respect.

## Current state

Only the marketing landing page exists. There is no backend, database, authentication, or dashboard yet. `/login` and `/register` are linked but not built. Figures, products, and testimonials on the landing page are sample content, not real data. Do not describe planned features as implemented.

## Stack and commands

Next.js 16 (App Router, React Compiler), React 19, TypeScript (strict), Tailwind CSS v4, HeroUI 3, Motion, Lenis, lucide-react, react-icons.

- `npm run dev`: development server on port 3000
- `npm run lint`: ESLint
- `npx tsc --noEmit`: type check
- `npm run build`: production build

Run lint, type check, and build before calling a change done. There are no tests yet.

## Layout

- `src/app/`: routes, the root `layout.tsx`, and `globals.css` (design tokens). `(home)/layout.tsx` adds the navbar, footer, and smooth scrolling to public pages
- `src/app/(dash)/dashboard/`: one folder per member role. `src/lib/dashboard-menu.ts` lists what each role can open
- `src/components/home/`: homepage sections, composed in `src/app/(home)/page.tsx`, plus the navbar, footer, newsletter, and smooth scrolling
- `src/components/authentication/`: login, registration, and log out
- `src/components/onboarding/`: creating or joining an organization
- `src/components/dashboard/`: sidebar, page header, and other shared dashboard pieces. Put views for one role in a folder named after it, such as `dashboard/sales-manager/`
- `src/components/ui/`: small shared pieces
- `src/lib/`: shared values such as easing curves and button classes

Import with the `@/` alias.

## Code conventions

- Server Components by default. Add `"use client"` only for state, effects, or animation.
- Change only what the task needs. Remove code and files your change makes unused.
- Use HeroUI for links and buttons, and `next/image` for images.
- Use the colour tokens and `type-display`, `type-h1` to `type-h4`, and `type-large` utilities from `globals.css` instead of new hex values or font sizes.
- Root font size scales with the window, so size with rem-based Tailwind classes.
- Write canonical Tailwind classes (`py-30`, not `py-[7.5rem]`).
- Every animation needs a reduced-motion fallback. Keep keyboard focus visible and controls labelled.
- Check layouts on mobile and desktop.

## Product rules

Apply these when building application features.

**Tenancy and access**
- Every tenant-scoped query must be filtered by organization on the server. Frontend filtering is not enough.
- Check permissions on the server for every action.
- Roles: Super Admin, Organization Owner, Organization Admin, Inventory Manager, Warehouse Manager, Procurement Officer, Sales Manager, Finance Officer, Viewer/Auditor.
- Log critical stock and admin actions, including failed ones, to an audit trail.

**Stock**
- Track available, reserved, damaged, quarantined, in-transit, and expired stock separately.
- Reservations must be safe under concurrency: never oversell or reserve twice.
- Block or restrict dispatch of expired batches.
- Partial receiving, partial fulfillment, and backorders are required.
- Ask for confirmation before irreversible actions.

**Money**
- Support both FIFO and weighted average cost. For 100 units at ৳100 then 100 at ৳120, issuing 150 gives FIFO COGS of ৳16,000, and WAC is ৳110 per unit.
- Currency is set per organization (examples use BDT).
- State how returns, adjustments, and rounding are handled.

**Reordering**
- Baseline: `max(0, maximum stock - available stock)`. Better: also use reserved stock, pending purchase orders, lead time, demand, and safety stock, and state the assumptions.

**Screens**
- Data views need loading, empty, error, and confirmation states, with search, filtering, sorting, and pagination.
- Support light and dark themes.

**Testing targets**
- 80% statement and 70% branch coverage; 90% for financial and security logic.

## Safety

Never commit secrets, `.env` files, or real customer data.

## Known quirks

- If the dev server shows old styles (all text at 16px), stop it, delete `.next/dev`, and start it again.
- `<body>` has `suppressHydrationWarning` because browser extensions add attributes to it. Do not use it to hide other hydration errors.
