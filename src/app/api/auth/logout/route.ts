import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionOrNull } from "@/lib/auth-guard";
import { recordAuditLog } from "@/lib/audit";

export async function POST() {
  const user = await getSessionOrNull();
  if (user) {
    await prisma.user.update({
      where: { id: user.id },
      data: { tokenVersion: { increment: 1 } },
    });
    await recordAuditLog({
      actorUserId: user.id,
      actorName: user.fullName,
      action: "LOGOUT",
      entityType: "AUTH",
      entityId: user.id,
      summary: `ออกจากระบบและเพิกถอน Session (${user.username})`,
    });
  }
  return NextResponse.json({ success: true });
}
