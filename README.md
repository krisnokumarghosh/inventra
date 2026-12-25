# Inventra

Inventra is a multi-tenant inventory management system for retailers, distributors, wholesalers and businesses with several warehouses.

"Multi-tenant" means many companies use the same app, and each company only sees its own data.

## Where we are now

| Part | Status |
| --- | --- |
| Landing page | Done (the figures and testimonials are sample content) |
| Registration, login, logout | Done |
| Onboarding page | Screen done. "Create" and "Join" organization do nothing yet |
| Organizations, roles, stock, purchasing, sales, finance | Not built yet |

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
    │   ├── layout.tsx         # root layout: font and toasts
    │   ├── globals.css        # colors, text sizes, toast styles
    │   ├── (home)/            # public pages with navbar and footer
    │   │   ├── page.tsx       # /
    │   │   ├── register/      # /register
    │   │   ├── login/         # /login
    │   │   └── onboarding/    # /onboarding (signed-in users only)
    │   └── api/auth/[...all]/ # Better Auth endpoints
    ├── components/
    │   ├── home/              # landing page sections
    │   ├── layout/            # navbar, menu, footer, smooth scroll
    │   ├── auth/              # login and registration forms
    │   ├── onboarding/        # organization choice, log out
    │   └── ui/                # small shared pieces
    ├── lib/
    │   ├── auth.ts            # Better Auth setup (server)
    │   ├── auth-client.ts     # auth functions for the browser
    │   ├── prisma.ts          # database connection
    │   ├── validation.ts      # form rules, used by browser and server
    │   ├── toasts.tsx         # successToast() and errorToast()
    │   └── styles.ts          # shared button styles and easing
    └── generated/prisma/      # created by `prisma generate`, not in Git
```

The `(home)` folder name is only for grouping. It does not appear in the URL.

## What we did

1. **Landing page:** built the homepage with animations, styled after [leadershipanddesign.org](https://www.leadershipanddesign.org/).
2. **Database and auth:** set up Better Auth, Prisma and Neon PostgreSQL.
3. **Registration:** name, email, password and an optional phone number.
4. **Login:** after registering or logging in, the user goes to `/onboarding`.
5. **Onboarding:** two choices, "Create organization" and "Join organization".
6. **Navigation:** a full-screen animated menu. The navbar hides when you scroll down.
7. **Messages:** toast notifications for success and errors.
8. **Design:** the auth and onboarding screens follow the same style as the homepage.

## How sign-up works

1. The form checks the fields and shows errors under them.
2. The server checks the name and phone again, because a request can skip the form.
3. Better Auth stores a hashed password, never the plain one.
4. The new user is signed in and sent to `/onboarding`.

Rules: the password needs at least 8 characters. The phone number is optional, but if given it must be exactly 11 digits.

Every new user has `isSuperAdmin: false`. Users cannot change it from a form or a request.

## Database tables

| Table | Holds |
| --- | --- |
| `user` | name, email, phone, `isSuperAdmin` |
| `account` | login method and hashed password |
| `session` | who is signed in |
| `verification` | temporary codes (not used yet) |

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

- Create and join organization
- User roles and permissions
- Dashboard
- Products, warehouses and stock
- Password reset
