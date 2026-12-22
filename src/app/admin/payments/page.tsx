import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/format";
import { PaymentsClient } from "@/components/admin/payments-client";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const [payments, partners, unpaidCommissions, pendingApproval] =
    await Promise.all([
      prisma.payment.findMany({
        include: {
          partner: { select: { id: true, partnerCode: true, fullName: true } },
          recordedByUser: { select: { fullName: true } },
          allocations: {
            include: {
              commission: {
                include: {
                  project: { select: { projectCode: true, title: true } },
                },
              },
            },
          },
          attachments: { select: { id: true, fileName: true } },
        },
        orderBy: { paidAt: "desc" },
      }),
      prisma.partner.findMany({
        select: { id: true, partnerCode: true, fullName: true },
        orderBy: { partnerCode: "asc" },
      }),
      prisma.projectCommission.findMany({
        where: {
          status: { in: ["UNPAID", "PARTIALLY_PAID"] },
          project: { status: { not: "CANCELLED" } },
        },
        include: {
          project: { select: { projectCode: true, title: true } },
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.projectCommission.findMany({
        where: {
          status: "PENDING_APPROVAL",
          project: { status: { not: "CANCELLED" } },
        },
        include: {
          partner: { select: { partnerCode: true, fullName: true } },
          project: { select: { projectCode: true, title: true } },
        },
        orderBy: { createdAt: "asc" },
      }),
    ]);

  return (
    <PaymentsClient
      initialPayments={payments.map((p) => ({
        id: p.id,
        paymentCode: p.paymentCode,
        partnerCode: p.partner.partnerCode,
        partnerName: p.partner.fullName,
        totalAmount: toNumber(p.totalAmount),
        paidAt: p.paidAt.toISOString(),
        method: p.method,
        referenceNo: p.referenceNo,
        notes: p.notes,
        recordedBy: p.recordedByUser.fullName,
        allocations: p.allocations.map((a) => ({
          id: a.id,
          projectCode: a.commission.project.projectCode,
          projectTitle: a.commission.project.title,
          amount: toNumber(a.amount),
        })),
        attachments: p.attachments,
      }))}
      partners={partners}
      unpaidCommissions={unpaidCommissions.map((c) => {
        const amount = toNumber(c.amount);
        const paidAmount = toNumber(c.paidAmount);
        return {
          id: c.id,
          partnerId: c.partnerId,
          projectCode: c.project.projectCode,
          projectTitle: c.project.title,
          amount,
          paidAmount,
          remainingAmount: Math.max(0, Number((amount - paidAmount).toFixed(2))),
        };
      })}
      pendingApprovalCommissions={pendingApproval.map((c) => ({
        id: c.id,
        partnerCode: c.partner.partnerCode,
        partnerName: c.partner.fullName,
        projectCode: c.project.projectCode,
        projectTitle: c.project.title,
        commissionType: c.commissionType,
        amount: toNumber(c.amount),
      }))}
    />
  );
}
