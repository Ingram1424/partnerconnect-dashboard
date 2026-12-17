import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth-guard";
import {
  computePartnerLevel,
  syncDescendantLevels,
  wouldCreateCycle,
} from "@/lib/partner-tree";
import { recordAuditLog } from "@/lib/audit";

const updatePartnerSchema = z.object({
  partnerCode: z.string().trim().min(2).optional(),
  fullName: z.string().trim().min(2).optional(),
  avatarUrl: z.string().trim().optional().nullable(),
  company: z.string().trim().optional().nullable(),
  position: z.string().trim().optional().nullable(),
  partnerTier: z.string().trim().optional(),
  phone: z.string().trim().optional().nullable(),
  email: z.string().trim().email("อีเมลไม่ถูกต้อง").optional().or(z.literal("")),
  joinedAt: z.string().optional(),
  parentPartnerId: z.string().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAdminApi();
  if (error) return error;

  const { id } = await context.params;
  const partner = await prisma.partner.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, username: true, status: true, lastLoginAt: true } },
      parentPartner: { select: { id: true, partnerCode: true, fullName: true } },
      subPartners: {
        select: { id: true, partnerCode: true, fullName: true, level: true, status: true },
      },
      viewerPermissions: {
        include: {
          targetPartner: { select: { id: true, partnerCode: true, fullName: true } },
        },
      },
    },
  });

  if (!partner) {
    return NextResponse.json({ error: "ไม่พบข้อมูลพาร์ทเนอร์" }, { status: 404 });
  }

  return NextResponse.json({ partner });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const { id } = await context.params;
  const existing = await prisma.partner.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "ไม่พบข้อมูลพาร์ทเนอร์" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updatePartnerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "ข้อมูลไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const d = parsed.data;

  // Cycle check if parentPartnerId is changing
  let newLevel = existing.level;
  const nextParentId =
    d.parentPartnerId !== undefined ? d.parentPartnerId || null : existing.parentPartnerId;

  if (nextParentId !== existing.parentPartnerId) {
    const cycle = await wouldCreateCycle(id, nextParentId);
    if (cycle) {
      return NextResponse.json(
        { error: "ไม่สามารถเลือกพาร์ทเนอร์ต้นสายนี้ได้ เนื่องจากจะเกิดความสัมพันธ์แบบวนซ้ำ" },
        { status: 400 }
      );
    }
    newLevel = await computePartnerLevel(nextParentId);
  }

  if (d.partnerCode && d.partnerCode !== existing.partnerCode) {
    const dup = await prisma.partner.findUnique({
      where: { partnerCode: d.partnerCode },
    });
    if (dup) {
      return NextResponse.json(
        { error: `รหัสพาร์ทเนอร์ ${d.partnerCode} ถูกใช้งานแล้ว` },
        { status: 409 }
      );
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const p = await tx.partner.update({
      where: { id },
      data: {
        ...(d.partnerCode !== undefined ? { partnerCode: d.partnerCode } : {}),
        ...(d.fullName !== undefined ? { fullName: d.fullName } : {}),
        ...(d.avatarUrl !== undefined ? { avatarUrl: d.avatarUrl || null } : {}),
        ...(d.company !== undefined ? { company: d.company || null } : {}),
        ...(d.position !== undefined ? { position: d.position || null } : {}),
        ...(d.partnerTier !== undefined ? { partnerTier: d.partnerTier } : {}),
        ...(d.phone !== undefined ? { phone: d.phone || null } : {}),
        ...(d.email !== undefined ? { email: d.email || null } : {}),
        ...(d.joinedAt ? { joinedAt: new Date(d.joinedAt) } : {}),
        ...(d.notes !== undefined ? { notes: d.notes || null } : {}),
        ...(d.status !== undefined ? { status: d.status } : {}),
        parentPartnerId: nextParentId,
        level: newLevel,
      },
    });

    if (d.status !== undefined || d.fullName !== undefined || d.email !== undefined) {
      await tx.user.update({
        where: { id: existing.userId },
        data: {
          ...(d.status !== undefined ? { status: d.status } : {}),
          ...(d.fullName !== undefined ? { fullName: d.fullName } : {}),
          ...(d.email !== undefined ? { email: d.email || null } : {}),
        },
      });
    }

    return p;
  });

  if (newLevel !== existing.level) {
    await syncDescendantLevels(id, newLevel);
  }

  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "UPDATE_PARTNER",
    entityType: "PARTNER",
    entityId: id,
    summary: `แก้ไขข้อมูลพาร์ทเนอร์ ${updated.partnerCode} (${updated.fullName})`,
    beforeData: {
      fullName: existing.fullName,
      status: existing.status,
      parentPartnerId: existing.parentPartnerId,
      level: existing.level,
    },
    afterData: {
      fullName: updated.fullName,
      status: updated.status,
      parentPartnerId: updated.parentPartnerId,
      level: updated.level,
    },
  });

  return NextResponse.json({ partner: updated });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const { id } = await context.params;
  const { searchParams } = new URL(req.url);
  const force = searchParams.get("force") === "true";

  const partner = await prisma.partner.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          referredLocations: true,
          referredProjects: true,
          commissions: true,
          payments: true,
          subPartners: true,
        },
      },
    },
  });

  if (!partner) {
    return NextResponse.json({ error: "ไม่พบข้อมูลพาร์ทเนอร์" }, { status: 404 });
  }

  const hasLinkedData =
    partner._count.referredLocations > 0 ||
    partner._count.referredProjects > 0 ||
    partner._count.commissions > 0 ||
    partner._count.payments > 0 ||
    partner._count.subPartners > 0;

  if (hasLinkedData && !force) {
    return NextResponse.json(
      {
        error:
          "ไม่สามารถลบพาร์ทเนอร์ที่มีสถานที่ โครงการ ส่วนแบ่ง หรือพาร์ทเนอร์ย่อยผูกอยู่ได้ แนะนำให้ใช้การระงับบัญชีแทน",
      },
      { status: 400 }
    );
  }

  await prisma.$transaction(async (tx) => {
    // Detach sub-partners if any
    await tx.partner.updateMany({
      where: { parentPartnerId: id },
      data: { parentPartnerId: null, level: 1 },
    });

    // Collect partner's projects & payments
    const partnerProjects = await tx.project.findMany({
      where: { referredByPartnerId: id },
      select: { id: true },
    });
    const projectIds = partnerProjects.map((p) => p.id);

    const partnerCommissions = await tx.projectCommission.findMany({
      where: {
        OR: [
          { partnerId: id },
          ...(projectIds.length > 0 ? [{ projectId: { in: projectIds } }] : []),
        ],
      },
      select: { id: true },
    });
    const commissionIds = partnerCommissions.map((c) => c.id);

    if (commissionIds.length > 0) {
      await tx.paymentAllocation.deleteMany({
        where: { commissionId: { in: commissionIds } },
      });
    }

    await tx.payment.deleteMany({ where: { partnerId: id } });

    if (commissionIds.length > 0) {
      await tx.projectCommission.deleteMany({
        where: { id: { in: commissionIds } },
      });
    }

    if (projectIds.length > 0) {
      await tx.project.deleteMany({ where: { id: { in: projectIds } } });
    }

    await tx.location.deleteMany({ where: { referredByPartnerId: id } });
    await tx.user.delete({ where: { id: partner.userId } });
  });

  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "DELETE_PARTNER",
    entityType: "PARTNER",
    entityId: id,
    summary: `ลบพาร์ทเนอร์ ${partner.partnerCode} (${partner.fullName})${force ? " พร้อมข้อมูลที่เกี่ยวข้อง" : ""}`,
  });

  return NextResponse.json({ success: true });
}
