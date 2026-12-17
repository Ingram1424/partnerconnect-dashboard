-- AlterTable
ALTER TABLE "company_settings"
ADD COLUMN IF NOT EXISTS "portal_name" TEXT NOT NULL DEFAULT 'PartnerConnect',
ADD COLUMN IF NOT EXISTS "portal_logo_url" TEXT;
