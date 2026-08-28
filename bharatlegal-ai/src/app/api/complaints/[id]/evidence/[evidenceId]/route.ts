import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import { requireOwnedComplaint } from "@/lib/api-guard";
import { getDb } from "@/lib/db";
import { decryptBuffer } from "@/lib/crypto";
import { logAudit } from "@/lib/audit";

interface EvidenceFileRow {
  filename: string;
  mime_type: string;
  storage_path: string;
  iv: string;
  auth_tag: string;
  deleted: number;
}

export async function GET(
  _req: NextRequest,
  ctx: RouteContext<"/api/complaints/[id]/evidence/[evidenceId]">
) {
  const { id, evidenceId } = await ctx.params;
  const auth = await requireOwnedComplaint(id);
  if ("error" in auth) return auth.error;

  const row = getDb()
    .prepare(
      `SELECT filename, mime_type, storage_path, iv, auth_tag, deleted
       FROM evidence WHERE id = ? AND complaint_id = ?`
    )
    .get(evidenceId, id) as EvidenceFileRow | undefined;

  if (!row || row.deleted) {
    return NextResponse.json({ error: "Evidence not found." }, { status: 404 });
  }

  const ciphertext = await fs.readFile(row.storage_path);
  const plaintext = decryptBuffer(ciphertext, row.iv, row.auth_tag);

  logAudit({ userId: auth.session.userId, action: "evidence_viewed", target: `${id}/${evidenceId}` });

  return new NextResponse(new Uint8Array(plaintext), {
    headers: {
      "content-type": row.mime_type,
      "content-disposition": `inline; filename="${encodeURIComponent(row.filename)}"`,
      "cache-control": "private, no-store",
    },
  });
}

export async function DELETE(
  _req: NextRequest,
  ctx: RouteContext<"/api/complaints/[id]/evidence/[evidenceId]">
) {
  const { id, evidenceId } = await ctx.params;
  const auth = await requireOwnedComplaint(id);
  if ("error" in auth) return auth.error;

  const row = getDb()
    .prepare(`SELECT storage_path FROM evidence WHERE id = ? AND complaint_id = ?`)
    .get(evidenceId, id) as { storage_path: string } | undefined;

  if (!row) {
    return NextResponse.json({ error: "Evidence not found." }, { status: 404 });
  }

  // Secure deletion: remove the ciphertext from disk and purge the database row.
  await fs.unlink(row.storage_path).catch(() => {});
  getDb().prepare(`DELETE FROM evidence WHERE id = ? AND complaint_id = ?`).run(evidenceId, id);

  logAudit({ userId: auth.session.userId, action: "evidence_deleted", target: `${id}/${evidenceId}` });

  return NextResponse.json({ ok: true });
}
