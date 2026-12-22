import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth-guard";
import { recordAuditLog } from "@/lib/audit";
import { toNumber } from "@/lib/format";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const { id } = await context.params;
  const existing = await prisma.payment.findUnique({
    where: { id },
    include: {
      partner: { select: { partnerCode: true, fullName: true } },
      allocations: {
        include: {
          commission: {
            include: {
              project: { select: { status: true } },
            },
          },
        },
      },
    },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "ไม่พบรายการจ่ายเงิน" },
      { status: 404 }
    );
  }

  await prisma.$transaction(async (tx) => {
    for (const alloc of existing.allocations) {
      const comm = alloc.commission;
      const currentPaid = toNumber(comm.paidAmount);
      const allocAmt = toNumber(alloc.amount);
      const nextPaid = Math.max(0, Number((currentPaid - allocAmt).toFixed(2)));
      const targetAmt = toNumber(comm.amount);

      const nextStatus =
        comm.status === "CANCELLED" || comm.project.status === "CANCELLED"
          ? "CANCELLED"
          : nextPaid >= targetAmt - 0.01 && targetAmt > 0
          ? "PAID"
          : nextPaid > 0
          ? "PARTIALLY_PAID"
          : "UNPAID";

      await tx.projectCommission.update({
        where: { id: comm.id },
        data: {
          paidAmount: new Prisma.Decimal(nextPaid),
          status: nextStatus,
        },
      });
    }

    await tx.attachment.deleteMany({ where: { paymentId: id } });
    await tx.paymentAllocation.deleteMany({ where: { paymentId: id } });
    await tx.payment.delete({ where: { id } });
  });

  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "VOID_PAYMENT",
    entityType: "PAYMENT",
    entityId: id,
    summary: `ยกเลิก (Void) รายการจ่ายเงิน ${existing.paymentCode} ของ ${existing.partner.fullName} จำนวน ${toNumber(existing.totalAmount).toLocaleString()} บาท และคืนยอดคงเหลือเรียบร้อย`,
    beforeData: {
      paymentCode: existing.paymentCode,
      totalAmount: existing.totalAmount.toString(),
      allocationsCount: existing.allocations.length,
    },
  });

  return NextResponse.json({ success: true });
}
