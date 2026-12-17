import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth-guard";
import { computePartnerLevel } from "@/lib/partner-tree";
import { recordAuditLog } from "@/lib/audit";
import { encryptSecret } from "@/lib/crypto-field";
import { toNumber } from "@/lib/format";

const createPartnerSchema = z.object({
  partnerCode: z.string().trim().min(2, "กรุณากรอกรหัสพาร์ทเนอร์"),
  fullName: z.string().trim().min(2, "กรุณากรอกชื่อ–นามสกุล"),
  company: z.string().trim().optional().nullable(),
  position: z.string().trim().optional().nullable(),
  partnerTier: z.string().trim().optional(),
  phone: z.string().trim().optional().nullable(),
  email: z.string().trim().email("อีเมลไม่ถูกต้อง").optional().or(z.literal("")),
  avatarUrl: z.string().trim().optional().nullable(),
  joinedAt: z.string().optional(),
  parentPartnerId: z.string().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
  username: z
    .string()
    .trim()
    .min(3, "Username ต้องมีอย่างน้อย 3 ตัวอักษร")
    .regex(/^[a-zA-Z0-9._-]+$/, "Username ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษ ตัวเลข และ . _ -"),
  password: z.string().min(6, "รหัสผ่านเริ่มต้นต้องมีอย่างน้อย 6 ตัวอักษร"),
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
});

export async function GET(req: Request) {
  const { error } = await requireAdminApi();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() || "";
  const status = searchParams.get("status") || "";
  const level = searchParams.get("level") || "";

  const partners = await prisma.partner.findMany({
    where: {
      ...(status === "ACTIVE" || status === "SUSPENDED" ? { status } : {}),
      ...(level ? { level: Number(level) } : {}),
      ...(q
        ? {
            OR: [
              { fullName: { contains: q, mode: "insensitive" } },
              { partnerCode: { contains: q, mode: "insensitive" } },
              { company: { contains: q, mode: "insensitive" } },
              { phone: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      user: { select: { id: true, username: true, status: true, lastLoginAt: true } },
      parentPartner: { select: { id: true, partnerCode: true, fullName: true } },
      _count: {
        select: {
          subPartners: true,
          referredLocations: true,
          referredProjects: true,
        },
      },
      referredProjects: {
        where: { status: { not: "CANCELLED" } },
        select: { id: true, projectValue: true },
      },
      commissions: {
        select: { amount: true, paidAmount: true },
      },
    },
    orderBy: [{ level: "asc" }, { partnerCode: "asc" }],
  });

  const data = partners.map((p) => {
    const totalProjectValue = p.referredProjects.reduce(
      (sum, prj) => sum + toNumber(prj.projectValue),
      0
    );
    const totalCommission = p.commissions.reduce(
      (sum, c) => sum + toNumber(c.amount),
      0
    );
    const paidCommission = p.commissions.reduce(
      (sum, c) => sum + toNumber(c.paidAmount),
      0
    );
    return {
      id: p.id,
      partnerCode: p.partnerCode,
      fullName: p.fullName,
      avatarUrl: p.avatarUrl,
      company: p.company,
      position: p.position,
      partnerTier: p.partnerTier,
      level: p.level,
      phone: p.phone,
      email: p.email,
      joinedAt: p.joinedAt,
      parentPartnerId: p.parentPartnerId,
      parentPartner: p.parentPartner,
      status: p.status,
      notes: p.notes,
      user: p.user,
      counts: p._count,
      totalProjectValue,
      totalCommission,
      paidCommission,
      pendingCommission: Math.max(0, totalCommission - paidCommission),
    };
  });

  return NextResponse.json({ partners: data });
}

export async function POST(req: Request) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const body = await req.json().catch(() => null);
  const parsed = createPartnerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "ข้อมูลไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const d = parsed.data;

  const [existingCode, existingUsername] = await Promise.all([
    prisma.partner.findUnique({ where: { partnerCode: d.partnerCode } }),
    prisma.user.findUnique({ where: { username: d.username } }),
  ]);

  if (existingCode) {
    return NextResponse.json(
      { error: `รหัสพาร์ทเนอร์ ${d.partnerCode} ถูกใช้งานแล้ว` },
      { status: 409 }
    );
  }
  if (existingUsername) {
    return NextResponse.json(
      { error: `Username "${d.username}" ถูกใช้งานแล้ว` },
      { status: 409 }
    );
  }

  const parentId = d.parentPartnerId || null;
  const level = await computePartnerLevel(parentId);
  const partnerTier =
    d.partnerTier?.trim() ||
    (level === 1 ? "พาร์ทเนอร์หลัก (Level 1)" : `พาร์ทเนอร์ย่อย (Level ${level})`);
  const passwordHash = await bcrypt.hash(d.password, 12);

  const created = await prisma.$transaction(async (tx) => {
    const newUser = await tx.user.create({
      data: {
        username: d.username,
        passwordHash,
        initialPasswordEnc: encryptSecret(d.password),
        fullName: d.fullName,
        email: d.email || null,
        role: "PARTNER",
        status: d.status ?? "ACTIVE",
      },
    });

    const newPartner = await tx.partner.create({
      data: {
        partnerCode: d.partnerCode,
        userId: newUser.id,
        fullName: d.fullName,
        avatarUrl: d.avatarUrl || null,
        company: d.company || null,
        position: d.position || null,
        partnerTier,
        level,
        phone: d.phone || null,
        email: d.email || null,
        joinedAt: d.joinedAt ? new Date(d.joinedAt) : new Date(),
        parentPartnerId: parentId,
        notes: d.notes || null,
        status: d.status ?? "ACTIVE",
      },
    });

    return newPartner;
  });

  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "CREATE_PARTNER",
    entityType: "PARTNER",
    entityId: created.id,
    summary: `สร้างพาร์ทเนอร์ ${created.partnerCode} (${created.fullName})`,
    afterData: {
      partnerCode: created.partnerCode,
      fullName: created.fullName,
      level: created.level,
      parentPartnerId: created.parentPartnerId,
      username: d.username,
    },
  });

  return NextResponse.json({ partner: created }, { status: 201 });
}
