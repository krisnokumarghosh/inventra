-- CreateEnum
CREATE TYPE "DispatchStatus" AS ENUM ('PACKED', 'SENT', 'CANCELLED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "SalesOrderStatus" ADD VALUE 'PARTIALLY_SENT';
ALTER TYPE "SalesOrderStatus" ADD VALUE 'SENT';

-- AlterEnum
ALTER TYPE "StockMovementType" ADD VALUE 'DISPATCH';

-- AlterTable
ALTER TABLE "sales_order_item" ADD COLUMN     "dispatched" DECIMAL(12,3) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "stock_movement" ADD COLUMN     "dispatchId" TEXT;

-- CreateTable
CREATE TABLE "dispatch" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "salesOrderId" TEXT NOT NULL,
    "status" "DispatchStatus" NOT NULL DEFAULT 'PACKED',
    "note" TEXT,
    "packedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentById" TEXT,
    "sentAt" TIMESTAMP(3),

    CONSTRAINT "dispatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dispatch_item" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "dispatchId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "stockId" TEXT NOT NULL,
    "quantity" DECIMAL(12,3) NOT NULL,

    CONSTRAINT "dispatch_item_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "dispatch_salesOrderId_idx" ON "dispatch"("salesOrderId");

-- CreateIndex
CREATE INDEX "dispatch_packedById_idx" ON "dispatch"("packedById");

-- CreateIndex
CREATE INDEX "dispatch_sentById_idx" ON "dispatch"("sentById");

-- CreateIndex
CREATE UNIQUE INDEX "dispatch_organizationId_number_key" ON "dispatch"("organizationId", "number");

-- CreateIndex
CREATE INDEX "dispatch_item_organizationId_idx" ON "dispatch_item"("organizationId");

-- CreateIndex
CREATE INDEX "dispatch_item_itemId_idx" ON "dispatch_item"("itemId");

-- CreateIndex
CREATE INDEX "dispatch_item_stockId_idx" ON "dispatch_item"("stockId");

-- CreateIndex
CREATE UNIQUE INDEX "dispatch_item_dispatchId_itemId_stockId_key" ON "dispatch_item"("dispatchId", "itemId", "stockId");

-- AddForeignKey
ALTER TABLE "stock_movement" ADD CONSTRAINT "stock_movement_dispatchId_fkey" FOREIGN KEY ("dispatchId") REFERENCES "dispatch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch" ADD CONSTRAINT "dispatch_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch" ADD CONSTRAINT "dispatch_salesOrderId_fkey" FOREIGN KEY ("salesOrderId") REFERENCES "sales_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch" ADD CONSTRAINT "dispatch_packedById_fkey" FOREIGN KEY ("packedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch" ADD CONSTRAINT "dispatch_sentById_fkey" FOREIGN KEY ("sentById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch_item" ADD CONSTRAINT "dispatch_item_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch_item" ADD CONSTRAINT "dispatch_item_dispatchId_fkey" FOREIGN KEY ("dispatchId") REFERENCES "dispatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch_item" ADD CONSTRAINT "dispatch_item_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "sales_order_item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch_item" ADD CONSTRAINT "dispatch_item_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "stock"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- A dispatch line always moves something, and nothing can be sent twice over.
ALTER TABLE "dispatch_item" ADD CONSTRAINT "dispatch_item_quantity_check" CHECK ("quantity" > 0);
ALTER TABLE "sales_order_item" ADD CONSTRAINT "sales_order_item_dispatched_check" CHECK ("dispatched" >= 0 AND "dispatched" <= "quantity");
