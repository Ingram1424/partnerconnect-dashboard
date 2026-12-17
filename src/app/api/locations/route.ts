import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth-guard";
import { recordAuditLog } from "@/lib/audit";
import { toNumber } from "@/lib/format";

const createLocationSchema = z.object({
  name: z.string().trim().min(2, "กรุณากรอกชื่อสถานที่"),
  type: z.enum([
    "CONDOMINIUM",
    "HOUSE",
    "HOSPITAL",
    "OFFICE_BUILDING",
    "HOTEL",
    "FACTORY",
    "OTHER",
  ]),
  address: z.string().trim().optional().nullable(),
  province: z.string().trim().optional().nullable(),
  contactName: z.string().trim().optional().nullable(),
  contactPhone: z.string().trim().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
  referredByPartnerId: z.string().min(1, "กรุณาเลือกพาร์ทเนอร์ผู้แนะนำ"),
  initialAreas: z
    .array(
      z.object({
        building: z.string().trim().optional().nullable(),
        floor: z.string().trim().optional().nullable(),
        zone: z.string().trim().optional().nullable(),
        label: z.string().trim().min(1),
      })
    )
    .optional(),
});

export async function GET(req: Request) {
  const { error } = await requireAdminApi();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() || "";
  const type = searchParams.get("type") || "";
  const partnerId = searchParams.get("partnerId") || "";

  const locations = await prisma.location.findMany({
    where: {
      ...(type ? { type: type as never } : {}),
      ...(partnerId ? { referredByPartnerId: partnerId } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { province: { contains: q, mode: "insensitive" } },
              { address: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      referredByPartner: {
        select: { id: true, partnerCode: true, fullName: true },
      },
      areas: { orderBy: { createdAt: "asc" } },
      projects: {
        where: { status: { not: "CANCELLED" } },
        select: { id: true, projectValue: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    locations: locations.map((loc) => ({
      ...loc,
      projectCount: loc.projects.length,
      totalProjectValue: loc.projects.reduce(
        (s, p) => s + toNumber(p.projectValue),
        0
      ),
    })),
  });
}

export async function POST(req: Request) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const body = await req.json().catch(() => null);
  const parsed = createLocationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "ข้อมูลไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const location = await prisma.location.create({
    data: {
      name: d.name,
      type: d.type,
      address: d.address || null,
      province: d.province || null,
      contactName: d.contactName || null,
      contactPhone: d.contactPhone || null,
      notes: d.notes || null,
      referredByPartnerId: d.referredByPartnerId,
      ...(d.initialAreas && d.initialAreas.length > 0
        ? {
            areas: {
              create: d.initialAreas.map((a) => ({
                building: a.building || null,
                floor: a.floor || null,
                zone: a.zone || null,
                label: a.label,
              })),
            },
          }
        : {}),
    },
    include: { areas: true },
  });

  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "CREATE_LOCATION",
    entityType: "LOCATION",
    entityId: location.id,
    summary: `เพิ่มสถานที่ ${location.name}`,
    afterData: { name: location.name, type: location.type },
  });

  return NextResponse.json({ location }, { status: 201 });
}
