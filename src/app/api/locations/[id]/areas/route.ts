import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth-guard";
import { recordAuditLog } from "@/lib/audit";

const areaSchema = z.object({
  building: z.string().trim().optional().nullable(),
  floor: z.string().trim().optional().nullable(),
  zone: z.string().trim().optional().nullable(),
  label: z.string().trim().min(1, "กรุณาระบุชื่อพื้นที่ เช่น ชั้น 1 หรือ อาคาร A — ชั้น 2"),
  notes: z.string().trim().optional().nullable(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const { id: locationId } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = areaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "ข้อมูลไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const area = await prisma.locationArea.create({
    data: {
      locationId,
      building: parsed.data.building || null,
      floor: parsed.data.floor || null,
      zone: parsed.data.zone || null,
      label: parsed.data.label,
      notes: parsed.data.notes || null,
    },
  });

  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "CREATE_LOCATION_AREA",
    entityType: "LOCATION_AREA",
    entityId: area.id,
    summary: `เพิ่มพื้นที่ย่อย "${area.label}"`,
  });

  return NextResponse.json({ area }, { status: 201 });
}

export async function DELETE(req: Request) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const { searchParams } = new URL(req.url);
  const areaId = searchParams.get("areaId");
  if (!areaId) {
    return NextResponse.json({ error: "กรุณาระบุ areaId" }, { status: 400 });
  }

  const area = await prisma.locationArea.findUnique({ where: { id: areaId } });
  if (!area) {
    return NextResponse.json({ error: "ไม่พบพื้นที่ย่อย" }, { status: 404 });
  }

  await prisma.locationArea.delete({ where: { id: areaId } });
  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "DELETE_LOCATION_AREA",
    entityType: "LOCATION_AREA",
    entityId: areaId,
    summary: `ลบพื้นที่ย่อย "${area.label}"`,
  });

  return NextResponse.json({ success: true });
}
