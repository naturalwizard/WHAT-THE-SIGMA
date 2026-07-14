import type { Prisma } from "@prisma/client";
import { prisma } from "./db";

/** Record an admin/system action in the audit log. Never throws. */
export async function logAudit(
  actorId: string,
  action: string,
  target?: { type: string; id: string },
  meta?: Prisma.InputJsonValue,
): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId,
        action,
        targetType: target?.type,
        targetId: target?.id,
        meta,
      },
    });
  } catch (err) {
    console.error("[audit] failed to record action", action, err);
  }
}
