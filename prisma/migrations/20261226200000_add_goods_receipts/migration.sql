-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PurchaseOrderStatus" ADD VALUE 'PARTIALLY_RECEIVED';
ALTER TYPE "PurchaseOrderStatus" ADD VALUE 'RECEIVED';

-- AlterEnum
ALTER TYPE "StockMovementType" ADD VALUE 'RECEIPT';

-- AlterTable
ALTER TABLE "stock_movement" ADD COLUMN     "receiptId" TEXT;

-- CreateTable
CREATE TABLE "goods_receipt" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "purchaseOrderId" TEXT NOT NULL,
    "warehouseId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "goods_receipt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "goods_receipt_item" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "receiptId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "batchNumber" TEXT NOT NULL DEFAULT '',
    "expiryDate" DATE,
    "quantity" DECIMAL(12,3) NOT NULL,
    "damaged" DECIMAL(12,3) NOT NULL DEFAULT 0,

    CONSTRAINT "goods_receipt_item_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "goods_receipt_purchaseOrderId_idx" ON "goods_receipt"("purchaseOrderId");

-- CreateIndex
CREATE INDEX "goods_receipt_warehouseId_idx" ON "goods_receipt"("warehouseId");

-- CreateIndex
CREATE INDEX "goods_receipt_userId_idx" ON "goods_receipt"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "goods_receipt_organizationId_number_key" ON "goods_receipt"("organizationId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "goods_receipt_organizationId_requestId_key" ON "goods_receipt"("organizationId", "requestId");

-- CreateIndex
CREATE INDEX "goods_receipt_item_organizationId_productId_idx" ON "goods_receipt_item"("organizationId", "productId");

-- CreateIndex
CREATE INDEX "goods_receipt_item_productId_idx" ON "goods_receipt_item"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "goods_receipt_item_receiptId_productId_key" ON "goods_receipt_item"("receiptId", "productId");

-- CreateIndex
CREATE INDEX "stock_movement_receiptId_idx" ON "stock_movement"("receiptId");

-- AddForeignKey
ALTER TABLE "stock_movement" ADD CONSTRAINT "stock_movement_receiptId_fkey" FOREIGN KEY ("receiptId") REFERENCES "goods_receipt"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goods_receipt" ADD CONSTRAINT "goods_receipt_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goods_receipt" ADD CONSTRAINT "goods_receipt_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "purchase_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goods_receipt" ADD CONSTRAINT "goods_receipt_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goods_receipt" ADD CONSTRAINT "goods_receipt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goods_receipt_item" ADD CONSTRAINT "goods_receipt_item_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goods_receipt_item" ADD CONSTRAINT "goods_receipt_item_receiptId_fkey" FOREIGN KEY ("receiptId") REFERENCES "goods_receipt"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goods_receipt_item" ADD CONSTRAINT "goods_receipt_item_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Not possible to express in schema.prisma.
ALTER TABLE "goods_receipt_item" ADD CONSTRAINT "goods_receipt_item_amounts" CHECK ("quantity" >= 0 AND "damaged" >= 0 AND "quantity" + "damaged" > 0);
