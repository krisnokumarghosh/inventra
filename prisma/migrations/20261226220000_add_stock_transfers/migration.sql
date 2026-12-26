-- CreateEnum
CREATE TYPE "TransferStatus" AS ENUM ('REQUESTED', 'APPROVED', 'IN_TRANSIT', 'PARTIALLY_RECEIVED', 'RECEIVED', 'REJECTED', 'CANCELLED');

-- AlterEnum
ALTER TYPE "StockMovementType" ADD VALUE 'TRANSFER';

-- AlterTable
ALTER TABLE "stock_movement" ADD COLUMN     "transferId" TEXT;

-- CreateTable
CREATE TABLE "stock_transfer" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "fromWarehouseId" TEXT NOT NULL,
    "toWarehouseId" TEXT NOT NULL,
    "status" "TransferStatus" NOT NULL DEFAULT 'REQUESTED',
    "note" TEXT,
    "requestedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stock_transfer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_transfer_item" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "transferId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "batchNumber" TEXT NOT NULL DEFAULT '',
    "expiryDate" DATE,
    "quantity" DECIMAL(12,3) NOT NULL,
    "received" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "damaged" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "missing" DECIMAL(12,3) NOT NULL DEFAULT 0,

    CONSTRAINT "stock_transfer_item_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stock_transfer_fromWarehouseId_idx" ON "stock_transfer"("fromWarehouseId");

-- CreateIndex
CREATE INDEX "stock_transfer_toWarehouseId_idx" ON "stock_transfer"("toWarehouseId");

-- CreateIndex
CREATE INDEX "stock_transfer_requestedById_idx" ON "stock_transfer"("requestedById");

-- CreateIndex
CREATE UNIQUE INDEX "stock_transfer_organizationId_number_key" ON "stock_transfer"("organizationId", "number");

-- CreateIndex
CREATE INDEX "stock_transfer_item_organizationId_productId_idx" ON "stock_transfer_item"("organizationId", "productId");

-- CreateIndex
CREATE INDEX "stock_transfer_item_productId_idx" ON "stock_transfer_item"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "stock_transfer_item_transferId_productId_batchNumber_key" ON "stock_transfer_item"("transferId", "productId", "batchNumber");

-- CreateIndex
CREATE INDEX "stock_movement_transferId_idx" ON "stock_movement"("transferId");

-- AddForeignKey
ALTER TABLE "stock_movement" ADD CONSTRAINT "stock_movement_transferId_fkey" FOREIGN KEY ("transferId") REFERENCES "stock_transfer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_transfer" ADD CONSTRAINT "stock_transfer_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_transfer" ADD CONSTRAINT "stock_transfer_fromWarehouseId_fkey" FOREIGN KEY ("fromWarehouseId") REFERENCES "warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_transfer" ADD CONSTRAINT "stock_transfer_toWarehouseId_fkey" FOREIGN KEY ("toWarehouseId") REFERENCES "warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_transfer" ADD CONSTRAINT "stock_transfer_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_transfer_item" ADD CONSTRAINT "stock_transfer_item_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_transfer_item" ADD CONSTRAINT "stock_transfer_item_transferId_fkey" FOREIGN KEY ("transferId") REFERENCES "stock_transfer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_transfer_item" ADD CONSTRAINT "stock_transfer_item_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Not possible to express in schema.prisma.
ALTER TABLE "stock_transfer" ADD CONSTRAINT "stock_transfer_places" CHECK ("fromWarehouseId" <> "toWarehouseId");
ALTER TABLE "stock_transfer_item" ADD CONSTRAINT "stock_transfer_item_amounts" CHECK ("quantity" > 0 AND "received" >= 0 AND "damaged" >= 0 AND "missing" >= 0 AND "received" + "damaged" + "missing" <= "quantity");
