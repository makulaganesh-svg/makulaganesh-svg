import type { ComplaintRecord, ValidationResult } from "./types";
import { isFinancialCategory } from "./categories";
import { getDb } from "./db";

const MOBILE_RE = /^[6-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateComplaint(
  complaint: ComplaintRecord,
  evidenceCount: number
): ValidationResult {
  const missingInformation: string[] = [];
  const missingDocuments: string[] = [];
  const invalidFormat: string[] = [];
  const duplicateInformation: string[] = [];
  const inconsistentDates: string[] = [];
  const f = complaint.facts;

  if (!f.fullName?.trim()) missingInformation.push("Complainant full name");
  if (!f.mobile?.trim()) missingInformation.push("Mobile number");
  if (!f.state?.trim()) missingInformation.push("State");
  if (!f.district?.trim()) missingInformation.push("District");
  if (!f.incidentDate?.trim()) missingInformation.push("Incident date");
  if (!f.whatHappened?.trim()) missingInformation.push("Description of what happened");

  if (isFinancialCategory(complaint.category)) {
    if (!f.amountInvolved?.trim()) missingInformation.push("Amount involved");
    if (!f.transactionId?.trim() && !f.upiId?.trim()) {
      missingInformation.push("Transaction ID or UPI ID");
    }
  }

  if (f.mobile && !MOBILE_RE.test(f.mobile.replace(/[\s+]/g, "").replace(/^91/, ""))) {
    invalidFormat.push("Mobile number does not look like a valid 10-digit Indian mobile number");
  }
  if (f.email && !EMAIL_RE.test(f.email)) {
    invalidFormat.push("Email address format looks invalid");
  }
  if (f.amountInvolved && Number.isNaN(Number(f.amountInvolved))) {
    invalidFormat.push("Amount involved should be a number");
  }

  if (f.incidentDate) {
    const incident = new Date(f.incidentDate);
    if (!Number.isNaN(incident.getTime()) && incident.getTime() > Date.now()) {
      inconsistentDates.push("Incident date is in the future");
    }
  }

  if (isFinancialCategory(complaint.category) && evidenceCount === 0) {
    missingDocuments.push(
      "No evidence uploaded yet (transaction receipt, screenshot or bank statement recommended)"
    );
  }

  if (f.transactionId) {
    const db = getDb();
    const dup = db
      .prepare(
        `SELECT id FROM complaints
         WHERE user_id = ? AND id != ? AND json_extract(facts_json, '$.transactionId') = ?`
      )
      .get(complaint.userId, complaint.id, f.transactionId);
    if (dup) {
      duplicateInformation.push(
        "This transaction ID already appears on another complaint you filed"
      );
    }
  }

  const ready =
    missingInformation.length === 0 &&
    invalidFormat.length === 0 &&
    duplicateInformation.length === 0 &&
    inconsistentDates.length === 0;

  return { missingInformation, missingDocuments, invalidFormat, duplicateInformation, inconsistentDates, ready };
}
