import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth-guard";
import { recordAuditLog } from "@/lib/audit";

const updateSchema = z.object({
  name: z.string().trim().min(2).optional(),
  type: z
    .enum([
      "CONDOMINIUM",
      "HOUSE",
      "HOSPITAL",
      "OFFICE_BUILDING",
      "HOTEL",
      "FACTORY",
      "OTHER",
    ])
    .optional(),
  address: z.string().trim().optional().nullable(),
  province: z.string().trim().optional().nullable(),
  contactName: z.string().trim().optional().nullable(),
  contactPhone: z.string().trim().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
  referredByPartnerId: z.string().min(1).optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAdminApi();
  if (error) return error;

  const { id } = await context.params;
  const location = await prisma.location.findUnique({
    where: { id },
    include: {
      referredByPartner: {
        select: { id: true, partnerCode: true, fullName: true },
      },
      areas: { orderBy: { createdAt: "asc" } },
      projects: {
        include: {
          locationArea: true,
          referredByPartner: {
            select: { id: true, partnerCode: true, fullName: true },
          },
          commissions: {
            include: {
              partner: {
                select: { id: true, partnerCode: true, fullName: true },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!location) {
    return NextResponse.json({ error: "ไม่พบข้อมูลสถานที่" }, { status: 404 });
  }
  return NextResponse.json({ location });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const { id } = await context.params;
  const existing = await prisma.location.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "ไม่พบข้อมูลสถานที่" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  }

  const updated = await prisma.location.update({
    where: { id },
    data: parsed.data,
  });

  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "UPDATE_LOCATION",
    entityType: "LOCATION",
    entityId: id,
    summary: `แก้ไขข้อมูลสถานที่ ${updated.name}`,
    beforeData: existing,
    afterData: updated,
  });

  return NextResponse.json({ location: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const { id } = await context.params;
  const loc = await prisma.location.findUnique({
    where: { id },
    include: { _count: { select: { projects: true } } },
  });
  if (!loc) {
    return NextResponse.json({ error: "ไม่พบข้อมูลสถานที่" }, { status: 404 });
  }
  if (loc._count.projects > 0) {
    return NextResponse.json(
      { error: "ไม่สามารถลบสถานที่ที่มีโครงการผูกอยู่ได้" },
      { status: 400 }
    );
  }

  await prisma.location.delete({ where: { id } });
  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "DELETE_LOCATION",
    entityType: "LOCATION",
    entityId: id,
    summary: `ลบสถานที่ ${loc.name}`,
  });

  return NextResponse.json({ success: true });
}
