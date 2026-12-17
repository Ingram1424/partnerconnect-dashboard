import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi, requireAuthApi } from "@/lib/auth-guard";
import { deleteUploadedFile, readUploadedFile } from "@/lib/storage";
import {
  getAuthorizedPartnerScope,
  getDescendantPartnerIds,
} from "@/lib/partner-tree";
import { recordAuditLog } from "@/lib/audit";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAuthApi();
  if (error || !user) return error;

  const { id } = await context.params;
  const attachment = await prisma.attachment.findUnique({
    where: { id },
    include: {
      project: { select: { referredByPartnerId: true } },
      payment: { select: { partnerId: true } },
    },
  });

  if (!attachment) {
    return NextResponse.json({ error: "ไม่พบเอกสารแนบ" }, { status: 404 });
  }

  // Server-side RBAC check for Partner downloads
  if (user.role === "PARTNER") {
    if (!user.partnerId) {
      return NextResponse.json({ error: "ไม่มีสิทธิ์เข้าถึงเอกสาร" }, { status: 403 });
    }
    const scope = await getAuthorizedPartnerScope(user.partnerId);

    let allowed = false;
    if (attachment.entityType === "PROJECT" && attachment.project) {
      allowed = scope.projectPartnerIds.includes(
        attachment.project.referredByPartnerId
      );
    } else if (attachment.entityType === "PAYMENT" && attachment.payment) {
      allowed = attachment.payment.partnerId === user.partnerId;
    } else if (attachment.entityType === "PARTNER") {
      const descendants = await getDescendantPartnerIds(user.partnerId);
      allowed =
        attachment.entityId === user.partnerId ||
        descendants.includes(attachment.entityId);
    }

    if (!allowed) {
      return NextResponse.json(
        { error: "คุณไม่มีสิทธิ์เปิดดูเอกสารแนบนี้" },
        { status: 403 }
      );
    }
  }

  try {
    const buffer = await readUploadedFile(attachment.storedName);
    const encodedName = encodeURIComponent(attachment.fileName);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": attachment.mimeType,
        "Content-Disposition": `inline; filename*=UTF-8''${encodedName}`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "ไม่พบไฟล์ในพื้นที่จัดเก็บ" }, { status: 404 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAdminApi();
  if (error || !user) return error;

  const { id } = await context.params;
  const attachment = await prisma.attachment.findUnique({ where: { id } });
  if (!attachment) {
    return NextResponse.json({ error: "ไม่พบเอกสารแนบ" }, { status: 404 });
  }

  await prisma.attachment.delete({ where: { id } });
  await deleteUploadedFile(attachment.storedName);

  await recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    action: "DELETE_ATTACHMENT",
    entityType: attachment.entityType,
    entityId: attachment.entityId,
    summary: `ลบเอกสารแนบ ${attachment.fileName}`,
  });

  return NextResponse.json({ success: true });
}
