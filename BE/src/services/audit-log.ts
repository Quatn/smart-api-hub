import db from "../db/client.js";
import type { AuthenticatedUser } from "../lib/auth.js";
import LogError from "../lib/errors/LogError.js";

export type AuditAction = "CREATE" | "UPDATE" | "DELETE";

type CreateAuditLogInput = {
  user?: AuthenticatedUser;
  action: AuditAction;
  resource_name: string;
  recordId?: number | null;
};

export async function createAuditLog({
  user,
  action,
  resource_name,
  recordId = null,
}: CreateAuditLogInput): Promise<void> {
  try {
    await db("audit_logs").insert({
      user_id: user?.id ?? null,
      action,
      resource_name,
      record_id: recordId,
    });
  }
  catch (error) {
    console.error("trace: ", error);
    throw new LogError(
      "Failed to create audit log",
      resource_name,
      recordId,
      action,
      user?.id ?? -1,
    );

  }
}
