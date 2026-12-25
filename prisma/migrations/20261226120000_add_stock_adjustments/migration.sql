-- CreateEnum
CREATE TYPE "StockCondition" AS ENUM ('AVAILABLE', 'DAMAGED', 'QUARANTINED');

-- CreateEnum
CREATE TYPE "AdjustmentKind" AS ENUM ('COUNT', 'CONDITION', 'REMOVAL');

-- CreateEnum
CREATE TYPE "AdjustmentReason" AS ENUM ('COUNT_DIFFERENCE', 'TYPING_MISTAKE', 'BROKEN', 'NEEDS_CHECK', 'PASSED_CHECK', 'LOST', 'STOLEN', 'EXPIRED', 'USED', 'OTHER');

-- AlterEnum
ALTER TYPE "StockMovementType" ADD VALUE 'ADJUSTMENT';

-- AlterTable
ALTER TABLE "stock_movement" ADD COLUMN     "adjustmentId" TEXT,
ADD COLUMN     "condition" "StockCondition" NOT NULL DEFAULT 'AVAILABLE';

-- CreateTable
CREATE TABLE "stock_adjustment" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "warehouseId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "batchNumber" TEXT NOT NULL DEFAULT '',
    "kind" "AdjustmentKind" NOT NULL,
    "reason" "AdjustmentReason" NOT NULL,
    "note" TEXT,
    "fromCondition" "StockCondition" NOT NULL,
    "toCondition" "StockCondition",
    "quantity" DECIMAL(14,3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_adjustment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stock_adjustment_organizationId_createdAt_idx" ON "stock_adjustment"("organizationId", "createdAt");

-- CreateIndex
CREATE INDEX "stock_adjustment_productId_idx" ON "stock_adjustment"("productId");

-- CreateIndex
CREATE INDEX "stock_adjustment_warehouseId_idx" ON "stock_adjustment"("warehouseId");

-- CreateIndex
CREATE INDEX "stock_adjustment_userId_idx" ON "stock_adjustment"("userId");

-- CreateIndex
CREATE INDEX "stock_movement_adjustmentId_idx" ON "stock_movement"("adjustmentId");

-- AddForeignKey
ALTER TABLE "stock_adjustment" ADD CONSTRAINT "stock_adjustment_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_adjustment" ADD CONSTRAINT "stock_adjustment_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_adjustment" ADD CONSTRAINT "stock_adjustment_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_adjustment" ADD CONSTRAINT "stock_adjustment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movement" ADD CONSTRAINT "stock_movement_adjustmentId_fkey" FOREIGN KEY ("adjustmentId") REFERENCES "stock_adjustment"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Added by hand: an adjustment always changes something.
ALTER TABLE "stock_adjustment" ADD CONSTRAINT "stock_adjustment_not_zero" CHECK ("quantity" <> 0);
