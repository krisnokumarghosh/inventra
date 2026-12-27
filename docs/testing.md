# Testing

## Running

```bash
npm test               # unit tests
npm run test:coverage  # with coverage; HTML report in coverage/
```

The tests are in `tests/unit/` and use Vitest. They run in Node, need no `.env` and never touch the database.

## Test cases

| File | Tests | What is checked |
| --- | --- | --- |
| `valuation.test.ts` | 13 | The PRD example (FIFO COGS ৳16,000, average ৳110), fallback cost, dispatch costs, returns from customers and to suppliers, rounding |
| `money.test.ts` | 15 | Order line rounding and tax, purchase order rules, supplier payments, profit periods, plan upgrades, billing limits, trial days |
| `permissions.test.ts` | 18 | Custom roles only take away, read-only, unknown API folders refused, every member API folder mapped, menu per role, who manages whom, plan limits, invitations |
| `returns-serials-counts.test.ts` | 10 | Return limits, serial numbers on returns, serial text rules, who handles returns and counts |
| `stock-rules.test.ts` | 13 | Quantities, opening stock, adjustments, no expired dispatch, transfers and arrivals, warehouse limits, bin codes |
| `trade-forms.test.ts` | 10 | Purchase requests, quotations, sales orders, partial receiving, packs, batches, serials |
| `csv.test.ts` | 8 | CSV writing and reading, formula injection guard, report date ranges |
| `insights-reorder.test.ts` | 9 | Movement classes, aging, forecast, stockout and overstock risk, holding cost |
| `dates-lists.test.ts` | 9 | Calendar days, date formats and time zones, dashboard period, list paging |
| `catalogue-forms.test.ts` | 15 | Product, account, organization, settings and supplier rules, safe redirect after sign-in, theme |

## Last run

Run on 2026-12-27 with Node 24.12.0 and Vitest 4.1.12, on the uncommitted `feature/remaining-features` working tree.

- **10 files, 120 tests, all passed.**
- `npx tsc --noEmit` and ESLint on the test files and configs: no errors.

### Coverage of the pure files

Scope: `src/lib/*.ts` and `src/lib/core/custom-roles.ts`, without `prisma.ts`, `auth.ts`, `auth-client.ts`, `fonts.ts` and `use-add-form.ts`, which need a database, a request or a browser.

| Measure | Result | Target in AGENTS.md |
| --- | --- | --- |
| Statements | 99.21% (1136/1145) | 80% |
| Branches | 98.07% (816/832) | 70% |
| Functions | 100% (240/240) | none set |
| Lines | 99.13% (803/810) | none set |

The files holding money and access rules (`valuation`, `profit`, `payment`, `plan-price`, `billing`, `purchase-order`, `custom-role`, `member`) each pass the 90% threshold set in `vitest.config.mts`.

### What this does not cover

Counting everything under `src/lib` (including `actions/`, `core/`, `super-admin/` and the files left out above), the same run gives:

| Statements | Branches | Functions | Lines |
| --- | --- | --- | --- |
| 41.74% (1136/2721) | 41.5% (816/1966) | 31.7% (240/757) | 37.77% (803/2126) |

**The project does not meet the AGENTS.md targets as a whole.** API routes under `src/app/api`, components and `src/proxy.ts` are not measured at all and have no unit tests. That leaves much of the financial and security logic untested by this suite:

- membership, role and audit checks (`lib/core/member.ts`, `lib/core/session.ts`) and the checks inside each route
- organization filtering of queries
- stock changes, locking and reservations under concurrency
- payment limits, Stripe confirmation and Super Admin actions
- the reorder suggestion, which is computed in SQL (`lib/core/reorder.ts`)

These need integration tests against a separate test database.

## End-to-end run (2026-12-27)

A temporary script drove a production build on a local port through the API and dashboard pages, using two throwaway organizations that were deleted afterwards. The script is not part of the repository.

| Run | Result |
| --- | --- |
| Settings, receiving with packs and serial numbers, dispatch, returns both ways, adjustment approval, cycle counts, bins, CSV, insights, custom roles, organization isolation, page rendering | 147 passed, 0 failed |
| Super Admin panel | 94 passed, 0 failed |

A browser pass then loaded 34 owner pages at desktop and mobile widths with no error screen and no sideways overflow. It had found the Members page crashing, which the API checks missed; this was fixed before the pass.

Not tested: real email delivery, Stripe payment against the live service, a deployed environment, concurrent stock changes under load, and the screens of roles other than owner.
