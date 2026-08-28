import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { requireOwnedComplaint } from "@/lib/api-guard";
import { getDb, EVIDENCE_DIR } from "@/lib/db";
import { generateId } from "@/lib/ids";
import { encryptBuffer, sha256 } from "@/lib/crypto";
import { nextEvidenceSeq, addStatusUpdate, setComplaintStatus } from "@/lib/repo";
import { logAudit } from "@/lib/audit";

const MAX_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB per file
const ALLOWED_TYPES = new Set([
  "image/jpeg", "image/png", "image/webp", "image/gif",
  "application/pdf",
  "video/mp4", "video/quicktime", "video/webm",
  "audio/mpeg", "audio/wav", "audio/mp4",
  "text/plain", "text/csv",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export async function POST(req: NextRequest, ctx: RouteContext<"/api/complaints/[id]/evidence">) {
  const { id } = await ctx.params;
  const auth = await requireOwnedComplaint(id);
  if ("error" in auth) return auth.error;

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const description = String(form?.get("description") ?? "").slice(0, 500);

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }
  if (file.size === 0 || file.size > MAX_SIZE_BYTES) {
    return NextResponse.json({ error: "File must be between 1 byte and 25 MB." }, { status: 400 });
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json({ error: `File type "${file.type}" is not accepted as evidence.` }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const digest = sha256(buffer);
  const { ciphertext, iv, authTag } = encryptBuffer(buffer);

  const evidenceId = generateId();
  const complaintDir = path.join(EVIDENCE_DIR, id);
  await fs.mkdir(complaintDir, { recursive: true });
  const storagePath = path.join(complaintDir, `${evidenceId}.enc`);
  await fs.writeFile(storagePath, ciphertext, { mode: 0o600 });

  const seqNo = nextEvidenceSeq(id);
  const now = new Date().toISOString();

  getDb()
    .prepare(
      `INSERT INTO evidence
       (id, complaint_id, seq_no, filename, mime_type, size_bytes, description, sha256, iv, auth_tag, storage_path, uploaded_at, deleted)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
    )
    .run(
      evidenceId, id, seqNo, file.name.slice(0, 255), file.type, file.size,
      description, digest, iv, authTag, storagePath, now
    );

  setComplaintStatus(id, "EVIDENCE_ATTACHED");
  addStatusUpdate(id, "internal", "EVIDENCE_ATTACHED", `Evidence ${String(seqNo).padStart(2, "0")} uploaded: ${file.name}`);
  logAudit({ userId: auth.session.userId, action: "evidence_uploaded", target: `${id}/${evidenceId}` });

  return NextResponse.json({ id: evidenceId, seqNo });
}
