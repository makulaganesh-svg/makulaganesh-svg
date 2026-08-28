import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const dataDir = path.join(process.cwd(), "data");
const evidenceDir = path.join(dataDir, "evidence");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(evidenceDir)) fs.mkdirSync(evidenceDir, { recursive: true });

export const EVIDENCE_DIR = evidenceDir;

declare global {
  var __bharatlegalDb: Database.Database | undefined;
}

function createConnection() {
  const db = new Database(path.join(dataDir, "app.db"));
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bharatlegal_id_counter (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      next_value INTEGER NOT NULL
    );
    INSERT OR IGNORE INTO bharatlegal_id_counter (id, next_value) VALUES (1, 1);

    CREATE TABLE IF NOT EXISTS complaints (
      id TEXT PRIMARY KEY,
      bharatlegal_id TEXT UNIQUE NOT NULL,
      user_id TEXT NOT NULL REFERENCES users(id),
      category TEXT NOT NULL,
      raw_description TEXT,
      facts_json TEXT NOT NULL DEFAULT '{}',
      draft_text TEXT,
      internal_status TEXT NOT NULL DEFAULT 'DRAFT_CREATED',
      approved_at TEXT,
      official_ack_number TEXT,
      official_ack_date TEXT,
      official_authority TEXT,
      official_ack_source TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS evidence (
      id TEXT PRIMARY KEY,
      complaint_id TEXT NOT NULL REFERENCES complaints(id),
      seq_no INTEGER NOT NULL,
      filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      sha256 TEXT NOT NULL,
      iv TEXT NOT NULL,
      auth_tag TEXT NOT NULL,
      storage_path TEXT NOT NULL,
      uploaded_at TEXT NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS status_updates (
      id TEXT PRIMARY KEY,
      complaint_id TEXT NOT NULL REFERENCES complaints(id),
      source TEXT NOT NULL,
      stage TEXT NOT NULL,
      note TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS advocate_requests (
      id TEXT PRIMARY KEY,
      complaint_id TEXT NOT NULL REFERENCES complaints(id),
      user_id TEXT NOT NULL,
      contact_name TEXT NOT NULL,
      contact_phone TEXT NOT NULL,
      preferred_time TEXT,
      message TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_log (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      action TEXT NOT NULL,
      target TEXT,
      ip TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_complaints_user ON complaints(user_id);
    CREATE INDEX IF NOT EXISTS idx_evidence_complaint ON evidence(complaint_id);
    CREATE INDEX IF NOT EXISTS idx_status_complaint ON status_updates(complaint_id);
  `);

  return db;
}

export function getDb(): Database.Database {
  if (!global.__bharatlegalDb) {
    global.__bharatlegalDb = createConnection();
  }
  return global.__bharatlegalDb;
}
