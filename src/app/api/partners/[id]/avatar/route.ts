import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-guard";
import { saveUploadedFile } from "@/lib/storage";
import { recordAuditLog } from "@/lib/audit";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAuthApi();
  if (error || !user) return error;

  const { id: partnerId } = await context.params;
  // Allow Admin OR the Partner editing their OWN avatar only
  if (user.role !== "ADMIN" && user.partnerId !== partnerId) {
    return NextResponse.json(
      { error: "คุณไม่มีสิทธิ์เปลี่ยนรูปโปรไฟล์ของผู้อื่น" },
      { status: 403 }
    );
  }
  const partner = await prisma.partner.findUnique({ where: { id: partnerId } });
  if (!partner) {
    return NextResponse.json({ error: "ไม่พบข้อมูลพาร์ทเนอร์" }, { status: 404 });
  }

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "กรุณาเลือกรูปภาพโปรไฟล์" }, { status: 400 });
  }
  if (!file.type.startsWith("image/")) {
    return NextResponse.json(
      { error: "รองรับเฉพาะไฟล์รูปภาพ (JPG, PNG, WEBP) เท่านั้น" },
      { status: 400 }
    );
  }

  try {
    const saved = await saveUploadedFile(file);
    const attachment = await prisma.attachment.create({
      data: {
        entityType: "PARTNER",
        entityId: partnerId,
        fileName: saved.fileName,
        storedName: saved.storedName,
        mimeType: saved.mimeType,
        fileSize: saved.fileSize,
        uploadedByUserId: user.id,
      },
    });

    const avatarUrl = `/api/attachments/${attachment.id}`;
    await prisma.partner.update({
      where: { id: partnerId },
      data: { avatarUrl },
    });

    await recordAuditLog({
      actorUserId: user.id,
      actorName: user.fullName,
      action: "UPDATE_PARTNER_AVATAR",
      entityType: "PARTNER",
      entityId: partnerId,
      summary: `อัปโหลดรูปโปรไฟล์ของพาร์ทเนอร์ ${partner.partnerCode}`,
    });

    return NextResponse.json({ avatarUrl });
  } catch (err) {
    const message = err instanceof Error ? err.message : "อัปโหลดรูปภาพไม่สำเร็จ";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
