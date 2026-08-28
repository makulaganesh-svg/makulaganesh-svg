import { getDb } from "./db";
import { generateId } from "./ids";
import type {
  ComplaintFacts,
  ComplaintRecord,
  ComplaintStatusValue,
  EvidenceRecord,
  StatusUpdateRecord,
  StatusSource,
} from "./types";

interface ComplaintRow {
  id: string;
  bharatlegal_id: string;
  user_id: string;
  category: string;
  raw_description: string | null;
  facts_json: string;
  draft_text: string | null;
  internal_status: string;
  approved_at: string | null;
  official_ack_number: string | null;
  official_ack_date: string | null;
  official_authority: string | null;
  official_ack_source: string | null;
  created_at: string;
  updated_at: string;
}

function rowToComplaint(row: ComplaintRow): ComplaintRecord {
  return {
    id: row.id,
    bharatlegalId: row.bharatlegal_id,
    userId: row.user_id,
    category: row.category as ComplaintRecord["category"],
    rawDescription: row.raw_description,
    facts: JSON.parse(row.facts_json) as ComplaintFacts,
    draftText: row.draft_text,
    internalStatus: row.internal_status as ComplaintStatusValue,
    approvedAt: row.approved_at,
    officialAckNumber: row.official_ack_number,
    officialAckDate: row.official_ack_date,
    officialAuthority: row.official_authority,
    officialAckSource: row.official_ack_source as ComplaintRecord["officialAckSource"],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getComplaintById(id: string): ComplaintRecord | null {
  const row = getDb().prepare("SELECT * FROM complaints WHERE id = ?").get(id) as
    | ComplaintRow
    | undefined;
  return row ? rowToComplaint(row) : null;
}

export function getComplaintByOfficialAck(ack: string): ComplaintRecord | null {
  const row = getDb()
    .prepare("SELECT * FROM complaints WHERE official_ack_number = ?")
    .get(ack) as ComplaintRow | undefined;
  return row ? rowToComplaint(row) : null;
}

export function getComplaintByBharatLegalId(blId: string): ComplaintRecord | null {
  const row = getDb().prepare("SELECT * FROM complaints WHERE bharatlegal_id = ?").get(blId) as
    | ComplaintRow
    | undefined;
  return row ? rowToComplaint(row) : null;
}

export function listComplaintsForUser(userId: string): ComplaintRecord[] {
  const rows = getDb()
    .prepare("SELECT * FROM complaints WHERE user_id = ? ORDER BY created_at DESC")
    .all(userId) as ComplaintRow[];
  return rows.map(rowToComplaint);
}

export function updateComplaintFacts(
  id: string,
  facts: ComplaintFacts,
  category: string
) {
  getDb()
    .prepare(
      `UPDATE complaints SET facts_json = ?, category = ?, updated_at = ? WHERE id = ?`
    )
    .run(JSON.stringify(facts), category, new Date().toISOString(), id);
}

export function updateComplaintDraft(id: string, draftText: string) {
  getDb()
    .prepare(`UPDATE complaints SET draft_text = ?, updated_at = ? WHERE id = ?`)
    .run(draftText, new Date().toISOString(), id);
}

export function setComplaintStatus(id: string, status: ComplaintStatusValue) {
  getDb()
    .prepare(`UPDATE complaints SET internal_status = ?, updated_at = ? WHERE id = ?`)
    .run(status, new Date().toISOString(), id);
}

export function approveComplaint(id: string) {
  const now = new Date().toISOString();
  getDb()
    .prepare(
      `UPDATE complaints SET internal_status = 'APPROVED', approved_at = ?, updated_at = ? WHERE id = ?`
    )
    .run(now, now, id);
}

export function recordOfficialAck(
  id: string,
  ackNumber: string,
  ackDate: string,
  authority: string
) {
  getDb()
    .prepare(
      `UPDATE complaints
       SET official_ack_number = ?, official_ack_date = ?, official_authority = ?,
           official_ack_source = 'user_entered', internal_status = 'OFFICIAL_ACK_RECORDED',
           updated_at = ?
       WHERE id = ?`
    )
    .run(ackNumber, ackDate, authority, new Date().toISOString(), id);
}

interface EvidenceRow {
  id: string;
  complaint_id: string;
  seq_no: number;
  filename: string;
  mime_type: string;
  size_bytes: number;
  description: string;
  sha256: string;
  uploaded_at: string;
  deleted: number;
}

function rowToEvidence(row: EvidenceRow): EvidenceRecord {
  return {
    id: row.id,
    complaintId: row.complaint_id,
    seqNo: row.seq_no,
    filename: row.filename,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    description: row.description,
    sha256: row.sha256,
    uploadedAt: row.uploaded_at,
    deleted: row.deleted ? 1 : 0,
  };
}

export function listEvidence(complaintId: string): EvidenceRecord[] {
  const rows = getDb()
    .prepare(
      `SELECT id, complaint_id, seq_no, filename, mime_type, size_bytes, description, sha256, uploaded_at, deleted
       FROM evidence WHERE complaint_id = ? ORDER BY seq_no ASC`
    )
    .all(complaintId) as EvidenceRow[];
  return rows.map(rowToEvidence);
}

export function nextEvidenceSeq(complaintId: string): number {
  const row = getDb()
    .prepare("SELECT COALESCE(MAX(seq_no), 0) AS maxSeq FROM evidence WHERE complaint_id = ?")
    .get(complaintId) as { maxSeq: number };
  return row.maxSeq + 1;
}

interface StatusRow {
  id: string;
  complaint_id: string;
  source: string;
  stage: string;
  note: string | null;
  created_at: string;
}

export function addStatusUpdate(
  complaintId: string,
  source: StatusSource,
  stage: string,
  note: string | null
) {
  getDb()
    .prepare(
      `INSERT INTO status_updates (id, complaint_id, source, stage, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(generateId(), complaintId, source, stage, note, new Date().toISOString());
}

export function listStatusUpdates(complaintId: string): StatusUpdateRecord[] {
  const rows = getDb()
    .prepare("SELECT * FROM status_updates WHERE complaint_id = ? ORDER BY created_at ASC")
    .all(complaintId) as StatusRow[];
  return rows.map((r) => ({
    id: r.id,
    complaintId: r.complaint_id,
    source: r.source as StatusSource,
    stage: r.stage,
    note: r.note,
    createdAt: r.created_at,
  }));
}
