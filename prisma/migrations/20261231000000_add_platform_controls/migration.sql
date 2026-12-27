ALTER TABLE "user" ADD COLUMN "disabledAt" TIMESTAMP(3);
ALTER TABLE "organization" ADD COLUMN "trialEndsAt" TIMESTAMP(3);
ALTER TABLE "audit_log" ALTER COLUMN "organizationId" DROP NOT NULL;

CREATE TABLE "failed_login" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "ip" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "failed_login_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "failed_login_createdAt_idx" ON "failed_login"("createdAt");
CREATE INDEX "failed_login_email_createdAt_idx" ON "failed_login"("email", "createdAt");
