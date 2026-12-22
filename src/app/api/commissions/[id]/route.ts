import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth-guard";
import { recordAuditLog } from "@/lib/audit";
import { roundHalfUp, toNumber } from "@/lib/format";

const updateSchema = z.object({
  commissionType: z.enum(["DIRECT", "NETWORK"]).optional(),
  calcMethod: z.enum(["FIXED", "PERCENTAGE"]).optional(),
  ratePercent: z.number().min(0).max(100).optional().nullable(),
  amount: z.number().min(0).optional(),
  status: z
    .enum(["PENDING_APPROVAL", "UNPAID", "PARTIALLY_PAID", "PAID"])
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
  const existing = await prisma.projectCommission.findUnique({
    where: { id },
    include: { project: { select: { projectValue: true, projectCode: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: "ไม่พบรายการส่วนแบ่ง" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  }

  const d = parsed.data;
  const paidNum = toNumber(existing.paidAmount);

  let nextAmount = toNumber(existing.amount);
  const nextMethod = d.calcMethod ?? existing.calcMethod;
  if (nextMethod === "PERCENTAGE" && d.ratePercent != null) {
    nextAmount = roundHalfUp(
      (toNumber(existing.project.projectValue) * d.ratePercent) / 100,
      2
    );
  } else if (d.amount !== undefined) {
    nextAmount = roundHalfUp(d.amount, 2);
  }

  if (nextAmount < paidNum) {
    return NextResponse.json(
      {
        error: `จำนวนส่วนแบ่งใหม่ (${nextAmount.toLocaleString()}) ต้องไม่น้อยกว่ายอดที่จ่ายไปแล้ว (${paidNum.toLocaleString()})`,
      },
      { status: 400 }
    );
  }

  let nextStatus = d.status ?? existing.status;
  if (paidNum >= nextAmount && nextAmount > 0) {
    nextStatus = "PAID";
  } else if (paidNum > 0 && paidNum < nextAmount) {
    nextStatus = "PARTIALLY_PAID";
  }

  const updated = await prisma.projectCommission.update({
    where: { id },
    data: {
      ...(d.commissionType !== undefined ? { commissionType: d.commissionType } : {}),
      calcMethod: nextMethod,
      ratePercent:
        nextMethod === "PERCENTAGE" && d.ratePercent != null
          ? new Prisma.Decimal(d.ratePercent)
          : nextMethod === "FIXED"
          ? null
          : existing.ratePercent,
      amount: new Prisma.Decimal(nextAmount),
      status: nextStatus,
      ...(d.notes !== undefined ? { notes: d.notes || null } : {}),
    },
  });

  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "UPDATE_COMMISSION",
    entityType: "COMMISSION",
    entityId: id,
    summary: `แก้ไขส่วนแบ่งโครงการ ${existing.project.projectCode} เป็น ${nextAmount.toLocaleString()} บาท (${nextStatus})`,
    beforeData: {
      amount: existing.amount.toString(),
      status: existing.status,
    },
    afterData: {
      amount: updated.amount.toString(),
      status: updated.status,
    },
  });

  return NextResponse.json({ commission: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const { id } = await context.params;
  const existing = await prisma.projectCommission.findUnique({
    where: { id },
    include: { _count: { select: { allocations: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: "ไม่พบรายการส่วนแบ่ง" }, { status: 404 });
  }
  if (existing._count.allocations > 0 || toNumber(existing.paidAmount) > 0) {
    return NextResponse.json(
      { error: "ไม่สามารถลบรายการส่วนแบ่งที่มีการจ่ายเงินแล้วได้" },
      { status: 400 }
    );
  }

  await prisma.projectCommission.delete({ where: { id } });
  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "DELETE_COMMISSION",
    entityType: "COMMISSION",
    entityId: id,
    summary: `ลบรายการส่วนแบ่ง (${existing.amount.toString()} บาท)`,
  });

  return NextResponse.json({ success: true });
}
