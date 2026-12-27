# API routes

Every route under `src/app/api`, as read from the code. The pages and server actions call these; they are not a public API.

## Who can call

| Short name | Roles |
| --- | --- |
| O | Owner |
| A | Admin |
| IM | Inventory manager |
| WM | Warehouse manager |
| PO | Procurement officer |
| SM | Sales manager |
| FO | Finance officer |
| V | Viewer |

- **Member** means any signed-in, active member of an organization that is not suspended.
- A custom role takes sections away from its base role, and a read-only one refuses every change (403).
- Signed out answers 401. A role that is not allowed answers 403. A conflict, such as a record changed in the meantime or a plan limit on users, answers 409.
- Errors are `{ success: false, message, errors? }`.
- Every member route works only on the caller's own organization.

## Accounts, organizations and members

| Route | Method | Who | What it does |
| --- | --- | --- | --- |
| `/api/auth/[...all]` | GET, POST | Anyone | Better Auth: sign up, verify email, sign in and out, password reset |
| `/api/organizations` | GET | Signed in | The caller's membership, or null |
| `/api/organizations` | POST | Signed in, not Super Admin | Creates an organization and makes the caller its owner. One per account |
| `/api/invite/[token]` | GET | Anyone with the link | What the invitation page shows |
| `/api/invite/[token]` | POST | Signed in with the invited email | Joins the organization |
| `/api/join-requests` | GET | Signed in | The caller's own request |
| `/api/join-requests` | POST | Signed in, verified, not Super Admin, without an organization | Asks to join. Asking again replaces the request |
| `/api/join-requests` | DELETE | Signed in | Withdraws the request |
| `/api/join-requests/[id]` | PATCH | O, A | Approves or rejects. Approving adds the member and emails them |
| `/api/members` | GET | O, A | Members, invitations, requests and custom roles |
| `/api/members` | POST | O, A | Invites by email with a role. Only O can invite an A |
| `/api/members/[id]` | PATCH | O, A | Changes role or custom role, disables or enables. Never yourself |
| `/api/invitations/[id]` | PATCH | O, A | Cancels an invitation or gives it a new link |
| `/api/members/roles` | POST | O, A (Growth or Scale) | Makes a custom role |
| `/api/members/roles/[id]` | PATCH | O, A (Growth or Scale) | Changes a custom role |
| `/api/members/roles/[id]` | DELETE | O, A | Deletes a custom role nobody holds |
| `/api/forbidden` | all | Anyone | Answers 403 for calls a custom role does not allow |

## Settings, billing, audit and overview

| Route | Method | Who | What it does |
| --- | --- | --- | --- |
| `/api/settings` | GET, PATCH | O, A | Reads or changes organization settings. Currency locks once amounts exist |
| `/api/settings/display` | GET | Member | Logo, date format, tax rate, default unit |
| `/api/settings/logo` | PUT | O, A | Changes or removes the logo |
| `/api/billing` | GET | O | Plan and usage |
| `/api/billing/checkout` | POST | O | Starts a Stripe test payment for a bigger plan |
| `/api/billing/confirm` | POST | O | Checks the payment with Stripe, upgrades the plan, emails a receipt |
| `/api/audit` | GET | O, A, V | Audit history, read only |
| `/api/overview` | GET | Member | Dashboard home figures and activity |

## Products

| Route | Method | Who | What it does |
| --- | --- | --- | --- |
| `/api/products` | GET | Member | List with search, filter, sort, pages. Cost hidden from SM and WM |
| `/api/products` | POST | O, A, IM | Adds a product or variant |
| `/api/products/[id]` | GET | Member | One product. Audit history is included for O, A, V |
| `/api/products/[id]` | PUT | O, A, IM | Edits |
| `/api/products/[id]` | PATCH | O, A, IM | Archives or restores |
| `/api/products/[id]/serials` | GET | Member | Serial numbers of a product |
| `/api/products/[id]/units` | POST | O, A, IM | Adds a pack, such as a carton |
| `/api/products/[id]/units/[unitId]` | DELETE | O, A, IM | Removes a pack |
| `/api/products/export` | GET | Member | CSV of the filtered products |
| `/api/products/import` | POST | O, A, IM | Checks a CSV and, with `commit`, adds the products. All or nothing |
| `/api/categories` | GET | Member | Categories |
| `/api/categories` | POST | O, A, IM | Adds a category |
| `/api/categories/[id]` | PATCH | O, A, IM | Renames a category |

## Stock, adjustments, counts and reorder

| Route | Method | Who | What it does |
| --- | --- | --- | --- |
| `/api/stock` | GET | Member | Stock levels |
| `/api/stock` | POST | O, A, IM | Adds opening stock, once per product, batch and warehouse |
| `/api/stock/[id]` | GET | Member | One product's stock and history (`id` is the product) |
| `/api/stock/options` | GET | Member | Products and warehouses for filters and forms |
| `/api/adjustments` | GET | O, A, IM, V | Adjustment history |
| `/api/adjustments` | POST | O, A, IM | Corrects a count, changes condition or removes stock. With approval on, IM only leaves a request |
| `/api/adjustments/options` | GET | O, A, IM | What the form can choose |
| `/api/adjustments/requests` | GET | O, A, IM, V | Waiting requests |
| `/api/adjustments/requests/[id]` | PATCH | O, A | Approves or rejects. Not your own request |
| `/api/counts` | GET | O, A, IM, WM, V | Cycle counts |
| `/api/counts` | POST | O, A, IM, WM | Starts a count of one warehouse |
| `/api/counts/[id]` | GET | O, A, IM, WM, V | One count |
| `/api/counts/[id]` | PATCH | O, A, IM, WM. Approve: O, A | Saves, submits, approves (changes stock) or cancels |
| `/api/reorder` | GET | O, A, IM, PO, V | Products that need ordering |
| `/api/insights` | GET | O, A, IM, PO, FO, V. Activity tab: O, A | Insight tabs, or CSV with `format=csv` |

## Warehouses, bins and transfers

| Route | Method | Who | What it does |
| --- | --- | --- | --- |
| `/api/warehouses` | GET | O, A, IM, WM, V | List |
| `/api/warehouses` | POST | O, A, WM | Adds, within the plan's limit (403 when full) |
| `/api/warehouses/[id]` | PUT | O, A, WM | Edits |
| `/api/warehouses/[id]` | PATCH | O, A, WM | Archives (only when empty) or restores |
| `/api/bins` | GET | O, A, IM, WM, V | Bins and stock lines of one warehouse |
| `/api/bins` | POST | O, A, WM | Adds a bin |
| `/api/bins` | PATCH | O, A, WM | Puts a stock line in a bin, or takes it out |
| `/api/bins/[id]` | DELETE | O, A, WM | Removes a bin. Stock stays in the warehouse |
| `/api/transfers` | GET | O, A, IM, WM, V | List |
| `/api/transfers` | POST | O, A, IM, WM | Requests a transfer. No stock moves yet |
| `/api/transfers/options` | GET | O, A, IM, WM | What the form can choose |
| `/api/transfers/[id]` | GET | O, A, IM, WM, V | One transfer |
| `/api/transfers/[id]` | PATCH | Approve, reject: O, A, IM. Cancel, send, receive, close: O, A, IM, WM | Moves the transfer to its next step |

## Purchasing and receiving

| Route | Method | Who | What it does |
| --- | --- | --- | --- |
| `/api/suppliers` | GET | O, A, PO, FO, V | List |
| `/api/suppliers` | POST | O, A, PO | Adds |
| `/api/suppliers/[id]` | GET | O, A, PO, FO, V | One supplier and its prices |
| `/api/suppliers/[id]` | PUT, PATCH | O, A, PO | Edits; archives or restores |
| `/api/suppliers/[id]/products/[productId]` | PUT, DELETE | O, A, PO | Sets or removes the supplier's price for a product |
| `/api/purchase-requests` | GET | O, A, PO, V | List |
| `/api/purchase-requests` | POST | O, A, PO | Makes a request |
| `/api/purchase-requests/options` | GET | O, A, PO | Products for the form |
| `/api/purchase-requests/[id]` | GET | O, A, PO, V | One request |
| `/api/purchase-requests/[id]` | PATCH | Approve, reject: O, or A for others' requests. Cancel: O, A or the requester | Decides a pending request |
| `/api/quotations` | GET | O, A, PO, V | List |
| `/api/quotations` | POST | O, A, PO | Records a supplier's quotation |
| `/api/quotations/options` | GET | O, A, PO, V | Suppliers and products |
| `/api/quotations/compare` | GET | O, A, PO, V | Unit prices for one product |
| `/api/quotations/[id]` | GET | O, A, PO, V | One quotation |
| `/api/quotations/[id]` | PATCH | O, A, PO | Accepts or rejects. Makes no order |
| `/api/purchase-orders` | GET | O, A, PO, FO, V | List |
| `/api/purchase-orders` | POST | O, A, PO | Saves a draft |
| `/api/purchase-orders/options` | GET | O, A, PO | Suppliers and prices for the form |
| `/api/purchase-orders/[id]` | GET | O, A, PO, FO, V | One order |
| `/api/purchase-orders/[id]` | PUT | O, A, PO | Edits a draft |
| `/api/purchase-orders/[id]` | PATCH | O, A, PO | Places, cancels or closes |
| `/api/receiving` | GET | O, A, WM, PO, V | Orders to receive and past receipts |
| `/api/receiving/[orderId]` | GET | O, A, WM, PO, V | One order's lines and receipts |
| `/api/receiving/[orderId]` | POST | O, A, WM | Books a delivery, in full or part |

## Sales, dispatch and returns

| Route | Method | Who | What it does |
| --- | --- | --- | --- |
| `/api/sales-orders` | GET | O, A, SM, FO, V | List |
| `/api/sales-orders` | POST | O, A, SM | Saves a draft. Holds no stock |
| `/api/sales-orders/options` | GET | O, A, SM | Warehouses and products for the form |
| `/api/sales-orders/[id]` | GET | O, A, SM, FO, V | One order |
| `/api/sales-orders/[id]` | PUT | O, A, SM | Edits a draft |
| `/api/sales-orders/[id]` | PATCH | O, A, SM | Confirms and holds stock, holds more for a backorder, or cancels |
| `/api/reservations` | GET | O, A, SM, V | Held stock |
| `/api/dispatches` | GET | O, A, WM, SM, V | Orders ready to pack and past dispatches |
| `/api/dispatches` | POST | O, A, WM, SM | Packs held stock |
| `/api/dispatches/[id]` | GET | O, A, WM, SM, V | One dispatch |
| `/api/dispatches/[id]` | PATCH | O, A, WM, SM | Sends (stock leaves) or unpacks |
| `/api/returns` | GET | O, A, SM, WM, PO, V | Returns. Customer ones: not PO. Supplier ones: not SM |
| `/api/returns` | POST | Customer: O, A, SM, WM. Supplier: O, A, PO, WM | Asks for a customer return, or sends goods back to a supplier |
| `/api/returns/options` | GET | Same as POST | Orders that can be returned |
| `/api/returns/[id]` | GET | O, A, SM, WM, PO, V | One return |
| `/api/returns/[id]` | PATCH | O, A, WM | Inspects a customer return: restock, quarantine, damaged, or reject |

## Finance and reports

| Route | Method | Who | What it does |
| --- | --- | --- | --- |
| `/api/valuation` | GET | O, A, FO, V | Stock value, FIFO and weighted average |
| `/api/profit` | GET | O, A, FO, V | Sales, cost of goods sold, gross profit |
| `/api/payments` | GET | O, A, FO, V | Supplier payments and balances |
| `/api/payments` | POST | O, A, FO | Records a payment made outside the app, never above what is owed |
| `/api/payments/options` | GET | O, A, FO | Suppliers owed and their orders |
| `/api/payments/[id]/void` | POST | O, A, FO | Voids a payment. It is never deleted |
| `/api/reports` | GET | O, A, FO, V | Stock, purchase and sales reports, or CSV with `format=csv` |

## Super Admin

All need `User.isSuperAdmin`.

| Route | Method | What it does |
| --- | --- | --- |
| `/api/super-admin/overview` | GET | Counts across the platform |
| `/api/super-admin/organizations` | GET | All organizations |
| `/api/super-admin/organizations/[id]` | GET | One organization with members, usage and payments |
| `/api/super-admin/organizations/[id]` | PATCH | Suspends or reactivates, changes plan, or gives a trial |
| `/api/super-admin/users` | GET | All accounts |
| `/api/super-admin/users/[id]` | GET | One account with sessions and refused sign-ins |
| `/api/super-admin/users/[id]` | PATCH | Disables, enables or signs out. Not Super Admin accounts |
| `/api/super-admin/subscriptions` | GET | Organizations per plan, revenue, payments |
| `/api/super-admin/usage` | GET | Usage counts per organization |
| `/api/super-admin/security` | GET | Refused sign-ins |
| `/api/super-admin/audit` | GET | What Super Admins have done |
| `/api/super-admin/export` | GET | Usage or payments as CSV |
