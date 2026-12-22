import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth-guard";
import { encryptSecret } from "@/lib/crypto-field";
import { recordAuditLog } from "@/lib/audit";

const updateUserSchema = z.object({
  fullName: z.string().trim().min(2).optional(),
  email: z.string().trim().email("อีเมลไม่ถูกต้อง").optional().or(z.literal("")),
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
  newPassword: z.string().min(6, "รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร").optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const { id } = await context.params;
  const target = await prisma.user.findUnique({
    where: { id },
    include: { partner: { select: { id: true } } },
  });
  if (!target) {
    return NextResponse.json({ error: "ไม่พบผู้ใช้งาน" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "ข้อมูลไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const d = parsed.data;

  if (id === user.id && d.status === "SUSPENDED") {
    return NextResponse.json(
      { error: "ไม่สามารถระงับบัญชีของตนเองได้" },
      { status: 400 }
    );
  }

  const passwordHash = d.newPassword
    ? await bcrypt.hash(d.newPassword, 12)
    : undefined;

  const updated = await prisma.$transaction(async (tx) => {
    const u = await tx.user.update({
      where: { id },
      data: {
        ...(d.fullName !== undefined ? { fullName: d.fullName } : {}),
        ...(d.email !== undefined ? { email: d.email || null } : {}),
        ...(d.status !== undefined ? { status: d.status } : {}),
        ...(d.status === "SUSPENDED" || passwordHash
          ? { tokenVersion: { increment: 1 } }
          : {}),
        ...(passwordHash
          ? {
              passwordHash,
              initialPasswordEnc: d.newPassword
                ? encryptSecret(d.newPassword)
                : null,
            }
          : {}),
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

    if (target.partner && d.status !== undefined) {
      await tx.partner.update({
        where: { id: target.partner.id },
        data: { status: d.status },
      });
    }

    return u;
  });

  if (d.newPassword) {
    await recordAuditLog({
      actorUserId: user.id,
      actorName: user.fullName,
      action: "RESET_PASSWORD",
      entityType: "USER",
      entityId: id,
      summary: `รีเซ็ตรหัสผ่านของบัญชี ${target.username}`,
    });
  }

  if (d.status && d.status !== target.status) {
    await recordAuditLog({
      actorUserId: user.id,
      actorName: user.fullName,
      action: d.status === "SUSPENDED" ? "SUSPEND_USER" : "ACTIVATE_USER",
      entityType: "USER",
      entityId: id,
      summary: `${d.status === "SUSPENDED" ? "ระงับบัญชี" : "เปิดใช้งานบัญชี"} ${target.username}`,
    });
  }

  return NextResponse.json({ user: updated });
}
