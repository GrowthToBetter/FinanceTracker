-- CreateTable
CREATE TABLE IF NOT EXISTS "SavingsGoal" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "walletId" INTEGER,
    "name" VARCHAR(255) NOT NULL,
    "targetAmount" BIGINT NOT NULL,
    "currentAmount" BIGINT NOT NULL DEFAULT 0,
    "deadline" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SavingsGoal_pkey" PRIMARY KEY ("id")
);

-- AlterTable Category: add per-user ownership
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "userId" INTEGER;

UPDATE "Category"
SET "userId" = COALESCE(
    (SELECT t."userId" FROM "Transaction" t WHERE t."categoryId" = "Category"."id" LIMIT 1),
    (SELECT b."userId" FROM "Budget" b WHERE b."categoryId" = "Category"."id" LIMIT 1),
    (SELECT u."id" FROM "User" u ORDER BY u."id" ASC LIMIT 1)
)
WHERE "userId" IS NULL;

DELETE FROM "Category" WHERE "userId" IS NULL;

ALTER TABLE "Category" ALTER COLUMN "userId" SET NOT NULL;

-- DropIndex: replace global idempotencyKey unique with per-user composite unique
DROP INDEX IF EXISTS "Transaction_idempotencyKey_key";

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Transaction_userId_idempotencyKey_key" ON "Transaction"("userId", "idempotencyKey");
CREATE INDEX IF NOT EXISTS "Wallet_userId_idx" ON "Wallet"("userId");
CREATE INDEX IF NOT EXISTS "Transaction_userId_date_idx" ON "Transaction"("userId", "date");
CREATE INDEX IF NOT EXISTS "Transaction_userId_categoryId_type_status_date_idx" ON "Transaction"("userId", "categoryId", "type", "status", "date");
CREATE INDEX IF NOT EXISTS "Transaction_fromWalletId_idx" ON "Transaction"("fromWalletId");
CREATE INDEX IF NOT EXISTS "Transaction_toWalletId_idx" ON "Transaction"("toWalletId");
CREATE INDEX IF NOT EXISTS "Category_userId_idx" ON "Category"("userId");
CREATE INDEX IF NOT EXISTS "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "SavingsGoal_userId_idx" ON "SavingsGoal"("userId");
CREATE INDEX IF NOT EXISTS "SavingsGoal_walletId_idx" ON "SavingsGoal"("walletId");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'Category_userId_fkey'
    ) THEN
        ALTER TABLE "Category" ADD CONSTRAINT "Category_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'SavingsGoal_userId_fkey'
    ) THEN
        ALTER TABLE "SavingsGoal" ADD CONSTRAINT "SavingsGoal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'SavingsGoal_walletId_fkey'
    ) THEN
        ALTER TABLE "SavingsGoal" ADD CONSTRAINT "SavingsGoal_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "Wallet"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
