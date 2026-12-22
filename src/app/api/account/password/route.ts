import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-guard";
import { recordAuditLog } from "@/lib/audit";

const schema = z.object({
  currentPassword: z.string().min(1, "กรุณากรอกรหัสผ่านปัจจุบัน"),
  newPassword: z.string().min(8, "รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร"),
});

export async function POST(req: Request) {
  const { error, user } = await requireAuthApi();
  if (error || !user) return error;

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "ข้อมูลไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
  if (!dbUser) {
    return NextResponse.json({ error: "ไม่พบผู้ใช้งาน" }, { status: 404 });
  }

  const valid = await bcrypt.compare(
    parsed.data.currentPassword,
    dbUser.passwordHash
  );
  if (!valid) {
    return NextResponse.json(
      { error: "รหัสผ่านปัจจุบันไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      initialPasswordEnc: null,
      mustChangePassword: false,
    },
  });

  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "CHANGE_OWN_PASSWORD",
    entityType: "USER",
    entityId: user.id,
    summary: `ผู้ใช้ ${user.username} เปลี่ยนรหัสผ่านด้วยตนเอง`,
  });

  return NextResponse.json({ success: true });
}
