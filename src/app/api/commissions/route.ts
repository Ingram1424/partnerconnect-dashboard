import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth-guard";
import { recordAuditLog } from "@/lib/audit";
import { roundHalfUp, toNumber } from "@/lib/format";

const createCommissionSchema = z.object({
  projectId: z.string().min(1, "กรุณาเลือกโครงการ"),
  partnerId: z.string().min(1, "กรุณาเลือกผู้รับส่วนแบ่ง"),
  commissionType: z.enum(["DIRECT", "NETWORK"]).default("DIRECT"),
  calcMethod: z.enum(["FIXED", "PERCENTAGE"]).default("FIXED"),
  ratePercent: z.number().min(0).max(100).optional().nullable(),
  amount: z.number().min(0).optional(),
  status: z
    .enum(["PENDING_APPROVAL", "UNPAID", "PARTIALLY_PAID", "PAID"])
    .default("UNPAID"),
  notes: z.string().trim().optional().nullable(),
});

export async function GET(req: Request) {
  const { error } = await requireAdminApi();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const partnerId = searchParams.get("partnerId") || "";
  const status = searchParams.get("status") || "";
  const type = searchParams.get("type") || "";
  const unpaidOnly = searchParams.get("unpaidOnly") === "true";

  const commissions = await prisma.projectCommission.findMany({
    where: {
      ...(partnerId ? { partnerId } : {}),
      ...(status ? { status: status as never } : {}),
      ...(type ? { commissionType: type as never } : {}),
      ...(unpaidOnly
        ? {
            status: { in: ["UNPAID", "PARTIALLY_PAID"] },
            project: { status: { not: "CANCELLED" } },
          }
        : {}),
    },
    include: {
      partner: { select: { id: true, partnerCode: true, fullName: true } },
      project: {
        select: {
          id: true,
          projectCode: true,
          title: true,
          projectValue: true,
          status: true,
          location: { select: { id: true, name: true } },
          locationArea: { select: { id: true, label: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    commissions: commissions.map((c) => {
      const amount = toNumber(c.amount);
      const paidAmount = toNumber(c.paidAmount);
      return {
        ...c,
        amount,
        paidAmount,
        remainingAmount: Math.max(0, Number((amount - paidAmount).toFixed(2))),
        ratePercent: c.ratePercent ? toNumber(c.ratePercent) : null,
        project: {
          ...c.project,
          projectValue: toNumber(c.project.projectValue),
        },
      };
    }),
  });
}

export async function POST(req: Request) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const body = await req.json().catch(() => null);
  const parsed = createCommissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "ข้อมูลไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const project = await prisma.project.findUnique({
    where: { id: d.projectId },
    select: { id: true, projectCode: true, title: true, projectValue: true, status: true },
  });
  if (!project) {
    return NextResponse.json({ error: "ไม่พบโครงการ" }, { status: 404 });
  }
  if (project.status === "CANCELLED") {
    return NextResponse.json(
      { error: "ไม่สามารถเพิ่มส่วนแบ่งการตลาดให้โครงการที่ยกเลิกแล้วได้" },
      { status: 400 }
    );
  }

  let computedAmount = d.amount ?? 0;
  if (d.calcMethod === "PERCENTAGE") {
    if (d.ratePercent == null) {
      return NextResponse.json(
        { error: "กรุณาระบุเปอร์เซ็นต์ส่วนแบ่ง" },
        { status: 400 }
      );
    }
    computedAmount = roundHalfUp(
      (toNumber(project.projectValue) * d.ratePercent) / 100,
      2
    );
  }

  const commission = await prisma.projectCommission.create({
    data: {
      projectId: d.projectId,
      partnerId: d.partnerId,
      commissionType: d.commissionType,
      calcMethod: d.calcMethod,
      ratePercent:
        d.calcMethod === "PERCENTAGE" && d.ratePercent != null
          ? new Prisma.Decimal(d.ratePercent)
          : null,
      amount: new Prisma.Decimal(computedAmount),
      paidAmount: new Prisma.Decimal(0),
      status: d.status,
      notes: d.notes || null,
    },
    include: {
      partner: { select: { partnerCode: true, fullName: true } },
    },
  });

  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "CREATE_COMMISSION",
    entityType: "COMMISSION",
    entityId: commission.id,
    summary: `กำหนดส่วนแบ่ง ${computedAmount.toLocaleString()} บาท ให้ ${commission.partner.fullName} ในโครงการ ${project.projectCode}`,
    afterData: {
      projectId: d.projectId,
      partnerId: d.partnerId,
      amount: computedAmount,
      commissionType: d.commissionType,
    },
  });

  return NextResponse.json({ commission }, { status: 201 });
}
