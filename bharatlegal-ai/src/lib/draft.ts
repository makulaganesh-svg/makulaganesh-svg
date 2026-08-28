import type { ComplaintRecord, EvidenceRecord } from "./types";
import { getCategory } from "./categories";

function v(value: string | undefined | null): string {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : "Not provided by complainant";
}

/**
 * Builds a factual complaint draft strictly from what the complainant
 * supplied. No legal sections, authorities, or accusations beyond the stated
 * facts are added — the model is a formatter here, not a source of claims.
 */
export function buildComplaintDraft(
  complaint: ComplaintRecord,
  evidence: EvidenceRecord[]
): string {
  const f = complaint.facts;
  const category = getCategory(complaint.category);
  const activeEvidence = evidence.filter((e) => !e.deleted);

  const lines: string[] = [];
  lines.push("CYBERCRIME COMPLAINT DRAFT");
  lines.push(`BharatLegal AI Reference: ${complaint.bharatlegalId}`);
  lines.push(`Drafted: ${new Date(complaint.updatedAt).toLocaleString("en-IN")}`);
  lines.push("");

  lines.push("1. COMPLAINANT DETAILS");
  lines.push(`Name: ${v(f.fullName)}`);
  lines.push(`Mobile: ${v(f.mobile)}`);
  lines.push(`Email: ${v(f.email)}`);
  lines.push(`State: ${v(f.state)}`);
  lines.push(`District: ${v(f.district)}`);
  lines.push("");

  lines.push("2. INCIDENT SUMMARY");
  lines.push(`Nature of Cybercrime: ${category?.label ?? complaint.category}`);
  lines.push(`Date of Incident: ${v(f.incidentDate)}`);
  lines.push(`Time of Incident: ${v(f.incidentTime)}`);
  lines.push(`Place / Digital Platform: ${v(f.location ?? f.suspectPlatform)}`);
  lines.push("");

  lines.push("3. TRANSACTION / FINANCIAL DETAILS");
  lines.push(`Amount Involved: ${f.amountInvolved ? `₹${f.amountInvolved}` : "Not applicable / not provided"}`);
  lines.push(`Transaction ID: ${v(f.transactionId)}`);
  lines.push(`UPI ID: ${v(f.upiId)}`);
  lines.push(`Bank: ${v(f.bankName)}`);
  lines.push("");

  lines.push("4. SUSPECT INFORMATION (as reported by complainant)");
  lines.push(`Phone Number Used by Suspect: ${v(f.suspectPhone)}`);
  lines.push(`Website / App / Social Media Account: ${v(f.suspectPlatform)}`);
  lines.push(`Other Suspect Information: ${v(f.suspectInfo)}`);
  lines.push("");

  lines.push("5. CHRONOLOGY OF EVENTS / WHAT HAPPENED");
  lines.push(v(f.whatHappened));
  lines.push("");

  lines.push("6. PREVIOUS ACTIONS TAKEN");
  lines.push(v(f.previousComplaint));
  lines.push("");

  lines.push("7. DIGITAL EVIDENCE / ATTACHMENTS");
  if (activeEvidence.length === 0) {
    lines.push("No evidence has been attached to this complaint yet.");
  } else {
    activeEvidence.forEach((e) => {
      lines.push(
        `EVIDENCE ${String(e.seqNo).padStart(2, "0")}: ${e.filename} (${e.mimeType}) — ${e.description || "No description provided"}`
      );
    });
  }
  lines.push("");

  lines.push("8. REQUESTED ACTION");
  lines.push(
    "The complainant requests that this matter be recorded and examined by the appropriate " +
      "cybercrime authority in accordance with law."
  );
  lines.push("");

  lines.push("---");
  lines.push(
    "This draft is generated from information provided by the complainant and is not a legal " +
      "opinion. It does not guarantee investigation, recovery of funds, arrest, conviction or " +
      "compensation. Please verify all details before submission and consult a qualified advocate " +
      "or the official cybercrime authority for legal advice."
  );

  return lines.join("\n");
}
