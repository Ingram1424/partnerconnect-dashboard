import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionOrNull, requireAdminApi } from "@/lib/auth-guard";
import {
  getCompanySettings,
  invalidateCompanySettingsCache,
} from "@/lib/settings";
import { recordAuditLog } from "@/lib/audit";

const updateSettingsSchema = z.object({
  companyName: z.string().trim().min(2, "กรุณากรอกชื่อบริษัท"),
  companyShortName: z.string().trim().min(1).max(16),
  logoUrl: z.string().trim().optional().nullable(),
  portalName: z.string().trim().min(2, "กรุณากรอกชื่อหน้าบ้านฝั่งพาร์ทเนอร์").optional(),
  portalLogoUrl: z.string().trim().optional().nullable(),
  primaryColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "รหัสสีต้องเป็น Hex เช่น #0F294A"),
  accentColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "รหัสสีต้องเป็น Hex เช่น #2563EB"),
  contactPhone: z.string().trim().optional().nullable(),
  contactEmail: z.string().trim().optional().nullable(),
  address: z.string().trim().optional().nullable(),
});

export async function GET() {
  const [user, settings] = await Promise.all([
    getSessionOrNull(),
    getCompanySettings(),
  ]);

  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({
      settings: {
        portalName: settings.portalName || "PartnerConnect",
        portalLogoUrl: settings.portalLogoUrl,
        primaryColor: settings.primaryColor,
        accentColor: settings.accentColor,
      },
    });
  }

  return NextResponse.json({ settings });
}

export async function PATCH(req: Request) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const body = await req.json().catch(() => null);
  const parsed = updateSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "ข้อมูลไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const before = await getCompanySettings();
  const updated = await prisma.companySetting.upsert({
    where: { id: 1 },
    update: {
      companyName: parsed.data.companyName,
      companyShortName: parsed.data.companyShortName,
      logoUrl: parsed.data.logoUrl || null,
      ...(parsed.data.portalName ? { portalName: parsed.data.portalName } : {}),
      ...(parsed.data.portalLogoUrl !== undefined
        ? { portalLogoUrl: parsed.data.portalLogoUrl || null }
        : {}),
      primaryColor: parsed.data.primaryColor,
      accentColor: parsed.data.accentColor,
      contactPhone: parsed.data.contactPhone || null,
      contactEmail: parsed.data.contactEmail || null,
      address: parsed.data.address || null,
    },
    create: {
      id: 1,
      companyName: parsed.data.companyName,
      companyShortName: parsed.data.companyShortName,
      logoUrl: parsed.data.logoUrl || null,
      portalName: parsed.data.portalName || "PartnerConnect",
      portalLogoUrl: parsed.data.portalLogoUrl || null,
      primaryColor: parsed.data.primaryColor,
      accentColor: parsed.data.accentColor,
      contactPhone: parsed.data.contactPhone || null,
      contactEmail: parsed.data.contactEmail || null,
      address: parsed.data.address || null,
    },
  });

  invalidateCompanySettingsCache();

  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "UPDATE_COMPANY_SETTINGS",
    entityType: "COMPANY_SETTING",
    entityId: "1",
    summary: `อัปเดตการตั้งค่าบริษัท (${updated.companyName})`,
    beforeData: before,
    afterData: updated,
  });

  return NextResponse.json({ settings: updated });
}
