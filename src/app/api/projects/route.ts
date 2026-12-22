import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth-guard";
import { recordAuditLog } from "@/lib/audit";
import { roundHalfUp, toNumber } from "@/lib/format";

const commissionItemSchema = z
  .object({
    partnerId: z.string().min(1),
    commissionType: z.enum(["DIRECT", "NETWORK"]).default("DIRECT"),
    calcMethod: z.enum(["FIXED", "PERCENTAGE"]).default("FIXED"),
    ratePercent: z
      .number()
      .min(0, "เปอร์เซ็นต์ส่วนแบ่งต้องไม่ติดลบ")
      .max(100, "เปอร์เซ็นต์ส่วนแบ่งต้องไม่เกิน 100%")
      .optional()
      .nullable(),
    amount: z.number().min(0, "จำนวนส่วนแบ่งต้องไม่ติดลบ"),
    status: z
      .enum(["PENDING_APPROVAL", "UNPAID", "PARTIALLY_PAID", "PAID", "CANCELLED"])
      .default("UNPAID"),
    notes: z.string().trim().optional().nullable(),
  })
  .refine(
    (c) =>
      c.calcMethod !== "PERCENTAGE" ||
      (c.ratePercent != null && c.ratePercent >= 0 && c.ratePercent <= 100),
    { message: "เปอร์เซ็นต์ส่วนแบ่งต้องอยู่ระหว่าง 0–100%" }
  );

const createProjectSchema = z
  .object({
    projectCode: z.string().trim().optional(),
    title: z.string().trim().min(2, "กรุณากรอกชื่อโครงการหรือรายการงาน"),
    description: z.string().trim().optional().nullable(),
    locationId: z.string().min(1, "กรุณาเลือกสถานที่"),
    locationAreaId: z.string().optional().nullable(),
    referredByPartnerId: z.string().min(1, "กรุณาเลือกพาร์ทเนอร์ผู้แนะนำ"),
    projectValue: z.number().min(0, "มูลค่างานต้องไม่ติดลบ"),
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
      .default("REFERRED"),
    notes: z.string().trim().optional().nullable(),
    commissionCalcMethod: z.enum(["FIXED", "PERCENTAGE"]).optional(),
    commissionRatePercent: z
      .number()
      .min(0, "เปอร์เซ็นต์ส่วนแบ่งต้องไม่ติดลบ")
      .max(100, "เปอร์เซ็นต์ส่วนแบ่งต้องไม่เกิน 100%")
      .optional()
      .nullable(),
    commissionAmount: z.number().min(0, "จำนวนส่วนแบ่งต้องไม่ติดลบ").optional(),
    commissions: z.array(commissionItemSchema).optional(),
  })
  .refine(
    (d) =>
      d.commissionRatePercent == null ||
      (d.commissionRatePercent >= 0 && d.commissionRatePercent <= 100),
    { message: "เปอร์เซ็นต์ส่วนแบ่งต้องอยู่ระหว่าง 0–100%" }
  );

export async function GET(req: Request) {
  const { error } = await requireAdminApi();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() || "";
  const status = searchParams.get("status") || "";
  const partnerId = searchParams.get("partnerId") || "";
  const locationId = searchParams.get("locationId") || "";

  const projects = await prisma.project.findMany({
    where: {
      ...(status ? { status: status as never } : {}),
      ...(partnerId ? { referredByPartnerId: partnerId } : {}),
      ...(locationId ? { locationId } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { projectCode: { contains: q, mode: "insensitive" } },
              { location: { name: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    include: {
      location: { select: { id: true, name: true, type: true } },
      locationArea: { select: { id: true, label: true, building: true, floor: true } },
      referredByPartner: { select: { id: true, partnerCode: true, fullName: true } },
      commissions: {
        include: {
          partner: { select: { id: true, partnerCode: true, fullName: true } },
        },
      },
      attachments: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    projects: projects.map((p) => {
      const activeComms =
        p.status === "CANCELLED"
          ? []
          : p.commissions.filter((c) => c.status !== "CANCELLED");
      return {
        ...p,
        projectValue: toNumber(p.projectValue),
        totalCommission: activeComms.reduce((s, c) => s + toNumber(c.amount), 0),
        totalPaidCommission: activeComms.reduce(
          (s, c) => s + toNumber(c.paidAmount),
          0
        ),
      };
    }),
  });
}

export async function POST(req: Request) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const body = await req.json().catch(() => null);
  const parsed = createProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "ข้อมูลไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const projectCode =
    d.projectCode?.trim() ||
    `PRJ-${new Date().getFullYear()}-${String(
      Math.floor(1000 + Math.random() * 9000)
    )}`;

  const existing = await prisma.project.findUnique({ where: { projectCode } });
  if (existing) {
    return NextResponse.json(
      { error: `รหัสโครงการ ${projectCode} ซ้ำในระบบ` },
      { status: 409 }
    );
  }

  const project = await prisma.$transaction(async (tx) => {
    const created = await tx.project.create({
      data: {
        projectCode,
        title: d.title,
        description: d.description || null,
        locationId: d.locationId,
        locationAreaId: d.locationAreaId || null,
        referredByPartnerId: d.referredByPartnerId,
        projectValue: new Prisma.Decimal(d.projectValue),
        startDate: d.startDate ? new Date(d.startDate) : null,
        endDate: d.endDate ? new Date(d.endDate) : null,
        status: d.status,
        notes: d.notes || null,
      },
    });

    if (d.commissions && d.commissions.length > 0) {
      await tx.projectCommission.createMany({
        data: d.commissions.map((c) => {
          const computedAmount =
            c.calcMethod === "PERCENTAGE" && c.ratePercent != null
              ? roundHalfUp((d.projectValue * c.ratePercent) / 100, 2)
              : roundHalfUp(c.amount, 2);
          return {
            projectId: created.id,
            partnerId: c.partnerId,
            commissionType: c.commissionType,
            calcMethod: c.calcMethod,
            ratePercent:
              c.calcMethod === "PERCENTAGE" && c.ratePercent != null
                ? new Prisma.Decimal(c.ratePercent)
                : null,
            amount: new Prisma.Decimal(computedAmount),
            paidAmount: new Prisma.Decimal(0),
            status: d.status === "CANCELLED" ? "CANCELLED" : c.status,
            notes: c.notes || null,
          };
        }),
      });
    }

    return created;
  });

  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "CREATE_PROJECT",
    entityType: "PROJECT",
    entityId: project.id,
    summary: `สร้างโครงการ ${project.projectCode} (${project.title}) มูลค่า ${d.projectValue.toLocaleString()} บาท`,
    afterData: {
      projectCode: project.projectCode,
      title: project.title,
      projectValue: d.projectValue,
      status: project.status,
    },
  });

  return NextResponse.json({ project }, { status: 201 });
}
