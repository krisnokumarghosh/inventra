-- CreateTable
CREATE TABLE "join_request" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "MemberRole" NOT NULL,
    "rejectedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "join_request_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "join_request_userId_key" ON "join_request"("userId");

-- CreateIndex
CREATE INDEX "join_request_organizationId_idx" ON "join_request"("organizationId");

-- AddForeignKey
ALTER TABLE "join_request" ADD CONSTRAINT "join_request_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "join_request" ADD CONSTRAINT "join_request_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Accounts made before email verification existed stay able to log in.
UPDATE "user" SET "emailVerified" = true;
