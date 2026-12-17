-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'PARTNER');
CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'SUSPENDED');
CREATE TYPE "LocationType" AS ENUM ('CONDOMINIUM', 'HOSPITAL', 'OFFICE_BUILDING', 'HOTEL', 'FACTORY', 'OTHER');
CREATE TYPE "ProjectStatus" AS ENUM ('REFERRED', 'SITE_SURVEY', 'QUOTED', 'PENDING_APPROVAL', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
CREATE TYPE "CommissionType" AS ENUM ('DIRECT', 'NETWORK');
CREATE TYPE "CommissionCalcMethod" AS ENUM ('FIXED', 'PERCENTAGE');
CREATE TYPE "CommissionStatus" AS ENUM ('PENDING_APPROVAL', 'UNPAID', 'PARTIALLY_PAID', 'PAID');
CREATE TYPE "PaymentMethod" AS ENUM ('BANK_TRANSFER', 'CASH', 'CHEQUE', 'OTHER');
CREATE TYPE "AttachmentEntityType" AS ENUM ('PROJECT', 'PAYMENT', 'LOCATION', 'PARTNER');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "email" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'PARTNER',
    "status" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "must_change_password" BOOLEAN NOT NULL DEFAULT false,
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "partners" (
    "id" TEXT NOT NULL,
    "partner_code" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "avatar_url" TEXT,
    "company" TEXT,
    "position" TEXT,
    "partner_tier" TEXT NOT NULL DEFAULT 'พาร์ทเนอร์หลัก',
    "level" INTEGER NOT NULL DEFAULT 1,
    "phone" TEXT,
    "email" TEXT,
    "joined_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "parent_partner_id" TEXT,
    "notes" TEXT,
    "status" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "partners_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "locations" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "LocationType" NOT NULL DEFAULT 'OTHER',
    "address" TEXT,
    "province" TEXT,
    "contact_name" TEXT,
    "contact_phone" TEXT,
    "notes" TEXT,
    "referred_by_partner_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "locations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "location_areas" (
    "id" TEXT NOT NULL,
    "location_id" TEXT NOT NULL,
    "building" TEXT,
    "floor" TEXT,
    "zone" TEXT,
    "label" TEXT NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "location_areas_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "projects" (
    "id" TEXT NOT NULL,
    "project_code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "location_id" TEXT NOT NULL,
    "location_area_id" TEXT,
    "referred_by_partner_id" TEXT NOT NULL,
    "project_value" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "start_date" TIMESTAMP(3),
    "end_date" TIMESTAMP(3),
    "status" "ProjectStatus" NOT NULL DEFAULT 'REFERRED',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "project_commissions" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "partner_id" TEXT NOT NULL,
    "commission_type" "CommissionType" NOT NULL DEFAULT 'DIRECT',
    "calc_method" "CommissionCalcMethod" NOT NULL DEFAULT 'FIXED',
    "rate_percent" DECIMAL(6,2),
    "amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "paid_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "status" "CommissionStatus" NOT NULL DEFAULT 'PENDING_APPROVAL',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "project_commissions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "payment_code" TEXT NOT NULL,
    "partner_id" TEXT NOT NULL,
    "total_amount" DECIMAL(14,2) NOT NULL,
    "paid_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "method" "PaymentMethod" NOT NULL DEFAULT 'BANK_TRANSFER',
    "reference_no" TEXT,
    "notes" TEXT,
    "recorded_by_user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "payment_allocations" (
    "id" TEXT NOT NULL,
    "payment_id" TEXT NOT NULL,
    "commission_id" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "payment_allocations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "partner_access_permissions" (
    "id" TEXT NOT NULL,
    "viewer_partner_id" TEXT NOT NULL,
    "target_partner_id" TEXT NOT NULL,
    "can_view_locations" BOOLEAN NOT NULL DEFAULT true,
    "can_view_projects" BOOLEAN NOT NULL DEFAULT true,
    "can_view_financials" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "partner_access_permissions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "attachments" (
    "id" TEXT NOT NULL,
    "entity_type" "AttachmentEntityType" NOT NULL,
    "entity_id" TEXT NOT NULL,
    "project_id" TEXT,
    "payment_id" TEXT,
    "file_name" TEXT NOT NULL,
    "stored_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "file_size" INTEGER NOT NULL,
    "uploaded_by_user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "attachments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "actor_user_id" TEXT,
    "actor_name" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT,
    "summary" TEXT NOT NULL,
    "before_data" JSONB,
    "after_data" JSONB,
    "ip_address" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "company_settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "company_name" TEXT NOT NULL DEFAULT 'Chang Pround Engineering',
    "company_short_name" TEXT NOT NULL DEFAULT 'CPE',
    "logo_url" TEXT,
    "primary_color" TEXT NOT NULL DEFAULT '#0F294A',
    "accent_color" TEXT NOT NULL DEFAULT '#2563EB',
    "contact_phone" TEXT,
    "contact_email" TEXT,
    "address" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "company_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");
CREATE UNIQUE INDEX "partners_partner_code_key" ON "partners"("partner_code");
CREATE UNIQUE INDEX "partners_user_id_key" ON "partners"("user_id");
CREATE INDEX "partners_parent_partner_id_idx" ON "partners"("parent_partner_id");
CREATE INDEX "partners_status_idx" ON "partners"("status");
CREATE INDEX "locations_referred_by_partner_id_idx" ON "locations"("referred_by_partner_id");
CREATE INDEX "locations_type_idx" ON "locations"("type");
CREATE INDEX "location_areas_location_id_idx" ON "location_areas"("location_id");
CREATE UNIQUE INDEX "projects_project_code_key" ON "projects"("project_code");
CREATE INDEX "projects_location_id_idx" ON "projects"("location_id");
CREATE INDEX "projects_location_area_id_idx" ON "projects"("location_area_id");
CREATE INDEX "projects_referred_by_partner_id_idx" ON "projects"("referred_by_partner_id");
CREATE INDEX "projects_status_idx" ON "projects"("status");
CREATE INDEX "project_commissions_project_id_idx" ON "project_commissions"("project_id");
CREATE INDEX "project_commissions_partner_id_idx" ON "project_commissions"("partner_id");
CREATE INDEX "project_commissions_status_idx" ON "project_commissions"("status");
CREATE UNIQUE INDEX "payments_payment_code_key" ON "payments"("payment_code");
CREATE INDEX "payments_partner_id_idx" ON "payments"("partner_id");
CREATE INDEX "payments_paid_at_idx" ON "payments"("paid_at");
CREATE INDEX "payment_allocations_payment_id_idx" ON "payment_allocations"("payment_id");
CREATE INDEX "payment_allocations_commission_id_idx" ON "payment_allocations"("commission_id");
CREATE UNIQUE INDEX "partner_access_permissions_viewer_partner_id_target_partner_id_key" ON "partner_access_permissions"("viewer_partner_id", "target_partner_id");
CREATE INDEX "attachments_entity_type_entity_id_idx" ON "attachments"("entity_type", "entity_id");
CREATE INDEX "attachments_project_id_idx" ON "attachments"("project_id");
CREATE INDEX "attachments_payment_id_idx" ON "attachments"("payment_id");
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- AddForeignKey
ALTER TABLE "partners" ADD CONSTRAINT "partners_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "partners" ADD CONSTRAINT "partners_parent_partner_id_fkey" FOREIGN KEY ("parent_partner_id") REFERENCES "partners"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "locations" ADD CONSTRAINT "locations_referred_by_partner_id_fkey" FOREIGN KEY ("referred_by_partner_id") REFERENCES "partners"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "location_areas" ADD CONSTRAINT "location_areas_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "projects" ADD CONSTRAINT "projects_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "projects" ADD CONSTRAINT "projects_location_area_id_fkey" FOREIGN KEY ("location_area_id") REFERENCES "location_areas"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "projects" ADD CONSTRAINT "projects_referred_by_partner_id_fkey" FOREIGN KEY ("referred_by_partner_id") REFERENCES "partners"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "project_commissions" ADD CONSTRAINT "project_commissions_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "project_commissions" ADD CONSTRAINT "project_commissions_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "partners"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payments" ADD CONSTRAINT "payments_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "partners"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payments" ADD CONSTRAINT "payments_recorded_by_user_id_fkey" FOREIGN KEY ("recorded_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payment_allocations" ADD CONSTRAINT "payment_allocations_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "payment_allocations" ADD CONSTRAINT "payment_allocations_commission_id_fkey" FOREIGN KEY ("commission_id") REFERENCES "project_commissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "partner_access_permissions" ADD CONSTRAINT "partner_access_permissions_viewer_partner_id_fkey" FOREIGN KEY ("viewer_partner_id") REFERENCES "partners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "partner_access_permissions" ADD CONSTRAINT "partner_access_permissions_target_partner_id_fkey" FOREIGN KEY ("target_partner_id") REFERENCES "partners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_uploaded_by_user_id_fkey" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
