import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth-guard";
import { saveUploadedFile } from "@/lib/storage";
import { recordAuditLog } from "@/lib/audit";
import type { AttachmentEntityType } from "@prisma/client";

const VALID_TYPES = new Set(["PROJECT", "PAYMENT", "LOCATION", "PARTNER"]);

export async function POST(req: Request) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "ไม่สามารถอ่านข้อมูลไฟล์ได้" }, { status: 400 });
  }

  const file = formData.get("file");
  const entityType = String(formData.get("entityType") || "");
  const entityId = String(formData.get("entityId") || "");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "กรุณาเลือกไฟล์ที่ต้องการอัปโหลด" }, { status: 400 });
  }
  if (!VALID_TYPES.has(entityType) || !entityId) {
    return NextResponse.json({ error: "ข้อมูลอ้างอิงเอกสารไม่ถูกต้อง" }, { status: 400 });
  }

  try {
    const saved = await saveUploadedFile(file);
    const attachment = await prisma.attachment.create({
      data: {
        entityType: entityType as AttachmentEntityType,
        entityId,
        projectId: entityType === "PROJECT" ? entityId : null,
        paymentId: entityType === "PAYMENT" ? entityId : null,
        fileName: saved.fileName,
        storedName: saved.storedName,
        mimeType: saved.mimeType,
        fileSize: saved.fileSize,
        uploadedByUserId: user.id,
      },
    });

    await recordAuditLog({
      actorUserId: user.id,
      actorName: user.fullName,
      action: "UPLOAD_ATTACHMENT",
      entityType,
      entityId,
      summary: `อัปโหลดไฟล์แนบ ${saved.fileName}`,
    });

    return NextResponse.json({ attachment }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "อัปโหลดไฟล์ไม่สำเร็จ";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
