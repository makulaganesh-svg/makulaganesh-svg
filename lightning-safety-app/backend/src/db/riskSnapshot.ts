import { db } from "./index";
import { PreviousRiskSnapshot } from "../services/alertEngine";

db.exec(`
CREATE TABLE IF NOT EXISTS user_last_risk (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  risk_level TEXT NOT NULL,
  data_unavailable INTEGER NOT NULL,
  source TEXT NOT NULL,
  nearest_warning_id TEXT,
  updated_at TEXT NOT NULL
);
`);

export const riskSnapshotRepo = {
  get(userId: string): PreviousRiskSnapshot | null {
    const row = db.prepare("SELECT * FROM user_last_risk WHERE user_id = ?").get(userId) as any;
    if (!row) return null;
    return {
      riskLevel: row.risk_level,
      dataUnavailable: !!row.data_unavailable,
      source: row.source,
      nearestWarningId: row.nearest_warning_id,
    };
  },
  set(userId: string, snapshot: PreviousRiskSnapshot) {
    db.prepare(
      `INSERT INTO user_last_risk (user_id, risk_level, data_unavailable, source, nearest_warning_id, updated_at)
       VALUES (@userId, @riskLevel, @dataUnavailable, @source, @nearestWarningId, @updatedAt)
       ON CONFLICT(user_id) DO UPDATE SET risk_level=excluded.risk_level, data_unavailable=excluded.data_unavailable,
         source=excluded.source, nearest_warning_id=excluded.nearest_warning_id, updated_at=excluded.updated_at`,
    ).run({
      userId,
      riskLevel: snapshot.riskLevel,
      dataUnavailable: snapshot.dataUnavailable ? 1 : 0,
      source: snapshot.source,
      nearestWarningId: snapshot.nearestWarningId,
      updatedAt: new Date().toISOString(),
    });
  },
};
