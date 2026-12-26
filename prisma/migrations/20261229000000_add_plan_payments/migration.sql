-- CreateTable
CREATE TABLE "plan_payment" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "plan" "Plan" NOT NULL,
    "amount" INTEGER NOT NULL,
    "currency" TEXT NOT NULL,
    "stripeSessionId" TEXT NOT NULL,
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "emailedAt" TIMESTAMP(3),

    CONSTRAINT "plan_payment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "plan_payment_stripeSessionId_key" ON "plan_payment"("stripeSessionId");

-- CreateIndex
CREATE INDEX "plan_payment_organizationId_idx" ON "plan_payment"("organizationId");

-- CreateIndex
CREATE INDEX "plan_payment_userId_idx" ON "plan_payment"("userId");

-- AddForeignKey
ALTER TABLE "plan_payment" ADD CONSTRAINT "plan_payment_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plan_payment" ADD CONSTRAINT "plan_payment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

