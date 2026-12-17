-- AlterTable
ALTER TABLE "users"
ADD COLUMN IF NOT EXISTS "initial_password_enc" TEXT;
