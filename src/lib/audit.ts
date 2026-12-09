import { query } from "./db";

export async function recordAuditLog(params: {
  actorUserId?: number | null;
  actorRole?: string;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  details?: Record<string, unknown>;
  ipAddress?: string;
}) {
  try {
    await query(
      `INSERT INTO audit_logs
        (actor_user_id, actor_role, action, entity_type, entity_id, details, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)`,
      [
        params.actorUserId ?? null,
        params.actorRole ?? "system",
        params.action,
        params.entityType,
        params.entityId !== undefined && params.entityId !== null
          ? String(params.entityId)
          : "",
        JSON.stringify(params.details ?? {}),
        params.ipAddress ?? "",
      ]
    );
  } catch (err) {
    console.error("[audit] Failed to write audit log:", err);
  }
}
