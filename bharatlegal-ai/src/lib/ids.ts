import { randomUUID } from "node:crypto";
import { getDb } from "./db";

export function generateId(): string {
  return randomUUID();
}

/**
 * Internal BharatLegal AI reference — NEVER an official government
 * acknowledgment number. Kept visually and structurally distinct
 * (BL-CYBER-<year>-<sequence>) so it can never be mistaken for one.
 */
export function nextBharatLegalId(): string {
  const db = getDb();
  const row = db
    .prepare(
      `UPDATE bharatlegal_id_counter SET next_value = next_value + 1
       WHERE id = 1 RETURNING next_value - 1 AS value`
    )
    .get() as { value: number };
  const year = new Date().getFullYear();
  const padded = String(row.value).padStart(4, "0");
  return `BL-CYBER-${year}-${padded}`;
}
