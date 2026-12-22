import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth-guard";
import { recordAuditLog } from "@/lib/audit";

const updateProjectSchema = z.object({
  title: z.string().trim().min(2).optional(),
  description: z.string().trim().optional().nullable(),
  locationId: z.string().min(1).optional(),
  locationAreaId: z.string().optional().nullable(),
  referredByPartnerId: z.string().min(1).optional(),
  projectValue: z.number().min(0).optional(),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  status: z
    .enum([
      "REFERRED",
      "SITE_SURVEY",
      "QUOTED",
      "PENDING_APPROVAL",
      "IN_PROGRESS",
      "COMPLETED",
      "CANCELLED",
    ])
    .optional(),
  notes: z.string().trim().optional().nullable(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const { id } = await context.params;
  const existing = await prisma.project.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "ไม่พบโครงการ" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "ข้อมูลไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const updated = await prisma.$transaction(async (tx) => {
    const u = await tx.project.update({
      where: { id },
      data: {
        ...(d.title !== undefined ? { title: d.title } : {}),
        ...(d.description !== undefined
          ? { description: d.description || null }
          : {}),
        ...(d.locationId !== undefined ? { locationId: d.locationId } : {}),
        ...(d.locationAreaId !== undefined
          ? { locationAreaId: d.locationAreaId || null }
          : {}),
        ...(d.referredByPartnerId !== undefined
          ? { referredByPartnerId: d.referredByPartnerId }
          : {}),
        ...(d.projectValue !== undefined
          ? { projectValue: new Prisma.Decimal(d.projectValue) }
          : {}),
        ...(d.startDate !== undefined
          ? { startDate: d.startDate ? new Date(d.startDate) : null }
          : {}),
        ...(d.endDate !== undefined
          ? { endDate: d.endDate ? new Date(d.endDate) : null }
          : {}),
        ...(d.status !== undefined ? { status: d.status } : {}),
        ...(d.notes !== undefined ? { notes: d.notes || null } : {}),
      },
    });

    if (d.status === "CANCELLED") {
      await tx.projectCommission.updateMany({
        where: { projectId: id },
        data: { status: "CANCELLED" },
      });
    } else if (existing.status === "CANCELLED" && d.status) {
      const comms = await tx.projectCommission.findMany({
        where: { projectId: id, status: "CANCELLED" },
      });
      for (const c of comms) {
        const amt = Number(c.amount.toString());
        const paid = Number(c.paidAmount.toString());
        const restoredStatus =
          paid >= amt && amt > 0
            ? "PAID"
            : paid > 0
            ? "PARTIALLY_PAID"
            : "UNPAID";
        await tx.projectCommission.update({
          where: { id: c.id },
          data: { status: restoredStatus },
        });
      }
    }

    return u;
  });

  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "UPDATE_PROJECT",
    entityType: "PROJECT",
    entityId: id,
    summary: `แก้ไขโครงการ ${updated.projectCode} (${updated.title})`,
    beforeData: {
      title: existing.title,
      projectValue: existing.projectValue.toString(),
      status: existing.status,
    },
    afterData: {
      title: updated.title,
      projectValue: updated.projectValue.toString(),
      status: updated.status,
    },
  });

  return NextResponse.json({ project: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const { id } = await context.params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      commissions: {
        include: { _count: { select: { allocations: true } } },
      },
    },
  });

  if (!project) {
    return NextResponse.json({ error: "ไม่พบโครงการ" }, { status: 404 });
  }

  const hasPaidAllocations = project.commissions.some(
    (c) => c._count.allocations > 0
  );
  if (hasPaidAllocations) {
    return NextResponse.json(
      { error: "ไม่สามารถลบโครงการที่มีประวัติการจ่ายส่วนแบ่งแล้วได้" },
      { status: 400 }
    );
  }

  await prisma.project.delete({ where: { id } });
  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "DELETE_PROJECT",
    entityType: "PROJECT",
    entityId: id,
    summary: `ลบโครงการ ${project.projectCode} (${project.title})`,
  });

  return NextResponse.json({ success: true });
}
