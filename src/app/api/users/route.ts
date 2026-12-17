import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth-guard";
import { recordAuditLog } from "@/lib/audit";

const createAdminSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username ต้องมีอย่างน้อย 3 ตัวอักษร")
    .regex(/^[a-zA-Z0-9._-]+$/, "Username ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษ ตัวเลข และ . _ -"),
  password: z.string().min(8, "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร"),
  fullName: z.string().trim().min(2, "กรุณากรอกชื่อ–นามสกุล"),
  email: z.string().trim().email("อีเมลไม่ถูกต้อง").optional().or(z.literal("")),
});

export async function GET() {
  const { error } = await requireAdminApi();
  if (error) return error;

  const users = await prisma.user.findMany({
    select: {
      id: true,
      username: true,
      fullName: true,
      email: true,
      role: true,
      status: true,
      lastLoginAt: true,
      createdAt: true,
      partner: {
        select: { id: true, partnerCode: true, fullName: true, level: true },
      },
    },
    orderBy: [{ role: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ users });
}

export async function POST(req: Request) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const body = await req.json().catch(() => null);
  const parsed = createAdminSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "ข้อมูลไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const exists = await prisma.user.findUnique({ where: { username: d.username } });
  if (exists) {
    return NextResponse.json(
      { error: `Username "${d.username}" ถูกใช้งานแล้ว` },
      { status: 409 }
    );
  }

  const passwordHash = await bcrypt.hash(d.password, 12);
  const created = await prisma.user.create({
    data: {
      username: d.username,
      passwordHash,
      fullName: d.fullName,
      email: d.email || null,
      role: "ADMIN",
      status: "ACTIVE",
    },
    select: {
      id: true,
      username: true,
      fullName: true,
      email: true,
      role: true,
      status: true,
    },
  });

  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "CREATE_ADMIN_USER",
    entityType: "USER",
    entityId: created.id,
    summary: `สร้างบัญชีผู้ดูแลระบบ ${created.username} (${created.fullName})`,
  });

  return NextResponse.json({ user: created }, { status: 201 });
}
