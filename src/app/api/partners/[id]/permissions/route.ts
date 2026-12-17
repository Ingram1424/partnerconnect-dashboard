import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth-guard";
import { recordAuditLog } from "@/lib/audit";

const schema = z.object({
  targetPartnerId: z.string().min(1),
  canViewLocations: z.boolean().default(true),
  canViewProjects: z.boolean().default(true),
  canViewFinancials: z.boolean().default(false),
});

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const { id: viewerPartnerId } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  }

  if (viewerPartnerId === parsed.data.targetPartnerId) {
    return NextResponse.json(
      { error: "ไม่ต้องกำหนดสิทธิ์ให้บัญชีตนเอง" },
      { status: 400 }
    );
  }

  const perm = await prisma.partnerAccessPermission.upsert({
    where: {
      viewerPartnerId_targetPartnerId: {
        viewerPartnerId,
        targetPartnerId: parsed.data.targetPartnerId,
      },
    },
    update: {
      canViewLocations: parsed.data.canViewLocations,
      canViewProjects: parsed.data.canViewProjects,
      canViewFinancials: parsed.data.canViewFinancials,
    },
    create: {
      viewerPartnerId,
      targetPartnerId: parsed.data.targetPartnerId,
      canViewLocations: parsed.data.canViewLocations,
      canViewProjects: parsed.data.canViewProjects,
      canViewFinancials: parsed.data.canViewFinancials,
    },
  });

  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "UPDATE_PARTNER_PERMISSION",
    entityType: "PARTNER_PERMISSION",
    entityId: perm.id,
    summary: `กำหนดสิทธิ์การดูข้อมูลเครือข่ายของพาร์ทเนอร์`,
    afterData: perm,
  });

  return NextResponse.json({ permission: perm });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const { id: viewerPartnerId } = await context.params;
  const { searchParams } = new URL(req.url);
  const targetPartnerId = searchParams.get("targetPartnerId");

  if (!targetPartnerId) {
    return NextResponse.json({ error: "ระบุ targetPartnerId" }, { status: 400 });
  }

  await prisma.partnerAccessPermission.deleteMany({
    where: { viewerPartnerId, targetPartnerId },
  });

  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "DELETE_PARTNER_PERMISSION",
    entityType: "PARTNER_PERMISSION",
    summary: `ยกเลิกสิทธิ์การดูข้อมูลเครือข่าย`,
  });

  return NextResponse.json({ success: true });
}
