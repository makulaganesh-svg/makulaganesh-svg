import { getDb } from "./db";
import { generateId } from "./ids";

export function logAudit(params: {
  userId: string | null;
  action: string;
  target?: string;
  ip?: string | null;
}) {
  const db = getDb();
  db.prepare(
    `INSERT INTO audit_log (id, user_id, action, target, ip, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    generateId(),
    params.userId,
    params.action,
    params.target ?? null,
    params.ip ?? null,
    new Date().toISOString()
  );
}
