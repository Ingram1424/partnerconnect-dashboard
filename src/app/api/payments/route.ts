import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth-guard";
import { recordAuditLog } from "@/lib/audit";
import { toNumber } from "@/lib/format";

const recordPaymentSchema = z.object({
  partnerId: z.string().min(1, "กรุณาเลือกพาร์ทเนอร์"),
  paidAt: z.string().optional(),
  method: z
    .enum(["BANK_TRANSFER", "CASH", "CHEQUE", "OTHER"])
    .default("BANK_TRANSFER"),
  referenceNo: z.string().trim().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
  allocations: z
    .array(
      z.object({
        commissionId: z.string().min(1),
        amount: z.number().positive("จำนวนเงินที่จ่ายต้องมากกว่า 0"),
      })
    )
    .min(1, "กรุณาเลือกรายการส่วนแบ่งอย่างน้อย 1 รายการ"),
});

export async function GET(req: Request) {
  const { error } = await requireAdminApi();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const partnerId = searchParams.get("partnerId") || "";

  const payments = await prisma.payment.findMany({
    where: {
      ...(partnerId ? { partnerId } : {}),
    },
    include: {
      partner: { select: { id: true, partnerCode: true, fullName: true } },
      recordedByUser: { select: { id: true, fullName: true } },
      allocations: {
        include: {
          commission: {
            include: {
              project: { select: { id: true, projectCode: true, title: true } },
            },
          },
        },
      },
      attachments: true,
    },
    orderBy: { paidAt: "desc" },
  });

  return NextResponse.json({
    payments: payments.map((p) => ({
      ...p,
      totalAmount: toNumber(p.totalAmount),
      allocations: p.allocations.map((a) => ({
        ...a,
        amount: toNumber(a.amount),
      })),
    })),
  });
}

export async function POST(req: Request) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const body = await req.json().catch(() => null);
  const parsed = recordPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "ข้อมูลไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const totalAmount = Number(
    d.allocations.reduce((s, a) => s + a.amount, 0).toFixed(2)
  );

  try {
    const payment = await prisma.$transaction(async (tx) => {
      // Verify all commissions belong to partner and are not overpaid or cancelled
      const commissionIds = d.allocations.map((a) => a.commissionId);
      const commissions = await tx.projectCommission.findMany({
        where: { id: { in: commissionIds } },
        include: {
          project: { select: { status: true, title: true } },
        },
      });

      const commMap = new Map(commissions.map((c) => [c.id, c]));

      for (const alloc of d.allocations) {
        const comm = commMap.get(alloc.commissionId);
        if (!comm) {
          throw new Error("ไม่พบรายการส่วนแบ่งบางรายการ");
        }
        if (comm.partnerId !== d.partnerId) {
          throw new Error("รายการส่วนแบ่งไม่ตรงกับพาร์ทเนอร์ที่เลือก");
        }
        if (comm.status === "CANCELLED" || comm.project.status === "CANCELLED") {
          throw new Error(
            `ไม่สามารถจ่ายส่วนแบ่งสำหรับโครงการที่ยกเลิกแล้วได้ (${comm.project.title})`
          );
        }
        if (comm.status === "PENDING_APPROVAL") {
          throw new Error(
            `รายการส่วนแบ่งของ "${comm.project.title}" ยังอยู่ในสถานะรออนุมัติ กรุณาอนุมัติก่อนบันทึกการจ่ายเงิน`
          );
        }
        const remaining = Number(
          (toNumber(comm.amount) - toNumber(comm.paidAmount)).toFixed(2)
        );
        if (alloc.amount > remaining + 0.01) {
          throw new Error(
            `ยอดจ่าย (${alloc.amount.toLocaleString()}) เกินยอดคงเหลือ (${remaining.toLocaleString()})`
          );
        }
      }

      const paymentCode = `PAY-${new Date().getFullYear()}-${String(
        Math.floor(1000 + Math.random() * 9000)
      )}`;

      const createdPayment = await tx.payment.create({
        data: {
          paymentCode,
          partnerId: d.partnerId,
          totalAmount: new Prisma.Decimal(totalAmount),
          paidAt: d.paidAt ? new Date(d.paidAt) : new Date(),
          method: d.method,
          referenceNo: d.referenceNo || null,
          notes: d.notes || null,
          recordedByUserId: user.id,
          allocations: {
            create: d.allocations.map((a) => ({
              commissionId: a.commissionId,
              amount: new Prisma.Decimal(a.amount),
            })),
          },
        },
        include: {
          partner: { select: { partnerCode: true, fullName: true } },
        },
      });

      // Update each commission's paidAmount and status atomically
      for (const alloc of d.allocations) {
        const comm = commMap.get(alloc.commissionId)!;
        const newPaid = Number(
          (toNumber(comm.paidAmount) + alloc.amount).toFixed(2)
        );
        const targetAmount = toNumber(comm.amount);
        const newStatus =
          newPaid >= targetAmount - 0.01 ? "PAID" : "PARTIALLY_PAID";

        await tx.projectCommission.update({
          where: { id: comm.id },
          data: {
            paidAmount: new Prisma.Decimal(newPaid),
            status: newStatus,
          },
        });
      }

      return createdPayment;
    });

    await recordAuditLog({
      actorUserId: user.id,
      actorName: user.fullName,
      action: "RECORD_PAYMENT",
      entityType: "PAYMENT",
      entityId: payment.id,
      summary: `บันทึกการจ่ายส่วนแบ่ง ${payment.paymentCode} ให้ ${payment.partner.fullName} จำนวน ${totalAmount.toLocaleString()} บาท`,
      afterData: {
        paymentCode: payment.paymentCode,
        totalAmount,
        method: d.method,
        allocationsCount: d.allocations.length,
      },
    });

    return NextResponse.json({ payment }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "ไม่สามารถบันทึกการจ่ายเงินได้";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
