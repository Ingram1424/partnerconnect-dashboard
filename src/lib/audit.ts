import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export async function recordAuditLog(params: {
  actorUserId?: string | null;
  actorName: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  beforeData?: unknown;
  afterData?: unknown;
  ipAddress?: string | null;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorUserId: params.actorUserId ?? null,
        actorName: params.actorName,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        summary: params.summary,
        beforeData:
          params.beforeData !== undefined
            ? (JSON.parse(JSON.stringify(params.beforeData)) as Prisma.InputJsonValue)
            : undefined,
        afterData:
          params.afterData !== undefined
            ? (JSON.parse(JSON.stringify(params.afterData)) as Prisma.InputJsonValue)
            : undefined,
        ipAddress: params.ipAddress ?? null,
      },
    });
  } catch (err) {
    console.error("Failed to record audit log:", err);
  }
}
