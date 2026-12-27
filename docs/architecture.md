# Architecture

One Next.js application holds the pages, the API and the server actions. PostgreSQL holds all data.

```mermaid
flowchart LR
  B[Browser] -->|page requests| P[proxy.ts]
  P --> SC["Server Components<br/>app/(dash), app/(home)"]
  B -->|form submits| SA["Server actions<br/>lib/actions"]
  B -->|sign up, log in| AUTH["/api/auth (Better Auth)"]
  SC -->|"serverFetch, with cookies"| API["API routes<br/>app/api"]
  SA -->|serverMutation| API
  API --> CORE["lib/core<br/>membership, roles, audit"]
  SC -->|session and membership| CORE
  CORE --> ORM[Prisma]
  API --> ORM
  AUTH --> ORM
  ORM --> DB[(PostgreSQL)]
  AUTH --> MAIL[Gmail SMTP]
  API --> MAIL
  API --> STRIPE["Stripe (test mode)"]
```

## How a request is checked

1. `src/proxy.ts` runs on `/api/*` and `/dashboard/*`. It refuses bodies and addresses holding the NUL character, and passes the path and method on for custom role checks.
2. Pages call `requireRole` (`lib/core/session.ts`).
3. API routes call `getApiMember` or `requireEditor` (`lib/core/member.ts`). These find the signed-in user's organization and role, close off suspended organizations and apply custom role limits.
4. Queries are filtered by that `organizationId`. It is never taken from the browser.
5. Changes that must hold together run in one transaction with row locks, and write their audit entry in it. Refused attempts are written to `audit_log` too.

Super Admin routes use `getApiSuperAdmin` instead, which checks `User.isSuperAdmin`.

## Rules shared by both sides

The top-level files in `src/lib` hold validation and calculations used by forms and API routes, so the two cannot disagree. They do not touch the database and are unit tested. Some rules are computed in the database instead, such as the reorder suggestion (`lib/core/reorder.ts`).

## Data model

Taken from [`prisma/schema.prisma`](../prisma/schema.prisma). Only keys and a few telling fields are shown. Nearly every business table has an `organizationId`; those links are left out of the later diagrams to keep them readable.

### Accounts and organizations

```mermaid
erDiagram
  User ||--o{ Session : has
  User ||--o{ Account : "signs in with"
  User ||--o{ Member : "is"
  User ||--o| JoinRequest : asks
  Organization ||--o{ Member : has
  Organization ||--o{ Invitation : sends
  Organization ||--o{ JoinRequest : receives
  Organization ||--o{ CustomRole : defines
  CustomRole |o--o{ Member : limits
  Organization ||--o{ PlanPayment : pays
  Organization |o--o{ AuditLog : records
  User ||--o{ AuditLog : acts
  User {
    string id PK
    string email UK
    boolean isSuperAdmin
  }
  Organization {
    string id PK
    Plan plan
    OrganizationStatus status
    string currency
  }
  Member {
    MemberRole role
    MemberStatus status
  }
```

`Verification` (email links) and `FailedLogin` (refused sign-ins) stand alone.

### Products, warehouses and stock

```mermaid
erDiagram
  Organization ||--o{ Product : owns
  Organization ||--o{ Warehouse : owns
  Organization ||--o{ Category : owns
  Category |o--o{ Category : "parent of"
  Category |o--o{ Product : groups
  Product |o--o{ Product : "variant of"
  Product ||--o{ UnitConversion : "packed as"
  Product ||--o{ SerialNumber : identifies
  Warehouse ||--o{ SerialNumber : holds
  Warehouse ||--o{ Bin : has
  Warehouse ||--o{ Stock : holds
  Product ||--o{ Stock : "stocked as"
  Bin |o--o{ Stock : places
  Stock ||--o{ CycleCountLine : counted
  CycleCount ||--o{ CycleCountLine : has
  Warehouse ||--o{ CycleCount : "counted in"
  Product ||--o{ StockMovement : history
  Warehouse ||--o{ StockMovement : history
  StockAdjustment |o--o{ StockMovement : writes
  Product ||--o{ StockAdjustment : corrects
  Organization ||--o{ AdjustmentRequest : "waits for approval"
  Product {
    string sku UK "per organization"
    decimal costPrice
  }
  Stock {
    string batchNumber
    date expiryDate
    decimal available
    decimal reserved
    decimal damaged
    decimal quarantined
    decimal inTransit
  }
  StockMovement {
    StockMovementType type
    decimal quantity
    decimal balance
    decimal unitCost
  }
```

### Purchasing

```mermaid
erDiagram
  Supplier ||--o{ SupplierProduct : prices
  Product ||--o{ SupplierProduct : "sold by"
  PurchaseRequest ||--o{ PurchaseRequestItem : has
  Supplier ||--o{ Quotation : offers
  Quotation ||--o{ QuotationItem : has
  Supplier ||--o{ PurchaseOrder : receives
  PurchaseOrder ||--o{ PurchaseOrderItem : has
  PurchaseOrder ||--o{ GoodsReceipt : "delivered by"
  GoodsReceipt ||--o{ GoodsReceiptItem : has
  Warehouse ||--o{ GoodsReceipt : into
  GoodsReceipt |o--o{ StockMovement : writes
  PurchaseOrder ||--o{ PurchaseReturn : "sent back"
  PurchaseReturn ||--o{ PurchaseReturnItem : has
  Stock ||--o{ PurchaseReturnItem : from
  Supplier ||--o{ SupplierPayment : paid
  PurchaseOrder |o--o{ SupplierPayment : for
```

### Sales and transfers

```mermaid
erDiagram
  Warehouse ||--o{ SalesOrder : serves
  SalesOrder ||--o{ SalesOrderItem : has
  SalesOrderItem ||--o{ StockReservation : holds
  Stock ||--o{ StockReservation : reserved
  SalesOrder ||--o{ Dispatch : "sent in"
  Dispatch ||--o{ DispatchItem : has
  SalesOrderItem ||--o{ DispatchItem : fills
  Stock ||--o{ DispatchItem : from
  Dispatch |o--o{ StockMovement : writes
  SalesOrder ||--o{ SalesReturn : "returned by"
  SalesReturn ||--o{ SalesReturnItem : has
  SalesOrderItem ||--o{ SalesReturnItem : of
  Warehouse ||--o{ StockTransfer : "from and to"
  StockTransfer ||--o{ StockTransferItem : has
  Product ||--o{ StockTransferItem : moves
  StockTransfer |o--o{ StockMovement : writes
```

## Money rules

- Stock is valued by FIFO and by weighted average cost, per organization, so a transfer changes no value (`lib/valuation.ts`).
- Order lines are rounded half up to 2 decimals and then added. Tax is worked out on the order total and only shown (`lib/purchase-order.ts`).
- Customer returns come back at the cost they left at. Supplier returns leave at the price paid.
