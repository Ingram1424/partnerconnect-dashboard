import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-guard";
import { recordAuditLog } from "@/lib/audit";

const selfProfileSchema = z.object({
  fullName: z.string().trim().min(2, "กรุณากรอกชื่อ–นามสกุล"),
  position: z.string().trim().optional().nullable(),
  company: z.string().trim().optional().nullable(),
  phone: z.string().trim().optional().nullable(),
  email: z.string().trim().email("อีเมลไม่ถูกต้อง").optional().or(z.literal("")),
});

export async function PATCH(req: Request) {
  const { error, user } = await requireAuthApi();
  if (error || !user) return error;

  if (user.role !== "PARTNER" || !user.partnerId) {
    return NextResponse.json(
      { error: "ไม่พบข้อมูลพาร์ทเนอร์ของบัญชีนี้" },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = selfProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "ข้อมูลไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const partnerId = user.partnerId;

  const updated = await prisma.$transaction(async (tx) => {
    const p = await tx.partner.update({
      where: { id: partnerId },
      data: {
        fullName: d.fullName,
        position: d.position || null,
        company: d.company || null,
        phone: d.phone || null,
        email: d.email || null,
      },
    });

    await tx.user.update({
      where: { id: user.id },
      data: {
        fullName: d.fullName,
        email: d.email || null,
      },
    });

    return p;
  });

  await recordAuditLog({
    actorUserId: user.id,
    actorName: updated.fullName,
    action: "PARTNER_UPDATE_OWN_PROFILE",
    entityType: "PARTNER",
    entityId: partnerId,
    summary: `พาร์ทเนอร์ ${updated.partnerCode} แก้ไขข้อมูลโปรไฟล์ของตนเอง`,
    afterData: {
      fullName: updated.fullName,
      phone: updated.phone,
      email: updated.email,
      position: updated.position,
    },
  });

  return NextResponse.json({ partner: updated });
}
