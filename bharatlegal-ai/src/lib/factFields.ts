import type { ComplaintFacts } from "./types";

export interface FactField {
  key: keyof ComplaintFacts;
  label: string;
  placeholder?: string;
  type?: "text" | "date" | "time" | "textarea";
  financialOnly?: boolean;
  mask?: boolean;
}

export const FACT_FIELDS: FactField[] = [
  { key: "fullName", label: "Full name" },
  { key: "mobile", label: "Mobile number", placeholder: "10-digit mobile number", mask: true },
  { key: "email", label: "Email (optional)" },
  { key: "state", label: "State" },
  { key: "district", label: "District" },
  { key: "incidentDate", label: "Incident date", type: "date" },
  { key: "incidentTime", label: "Incident time (approx.)", type: "time" },
  { key: "location", label: "Location / digital platform where it happened" },
  { key: "amountInvolved", label: "Amount involved (₹)", financialOnly: true },
  { key: "transactionId", label: "Transaction ID / UTR", financialOnly: true, mask: true },
  { key: "upiId", label: "UPI ID (if applicable)", financialOnly: true, mask: true },
  { key: "bankName", label: "Bank", financialOnly: true },
  { key: "suspectPhone", label: "Phone number used by the suspect (if known)", mask: true },
  { key: "suspectPlatform", label: "Website / app / social-media account of the suspect" },
  { key: "suspectInfo", label: "Any other information about the suspect", type: "textarea" },
  { key: "whatHappened", label: "What happened — chronology of events", type: "textarea" },
  { key: "previousComplaint", label: "Have you reported this elsewhere before? (bank, police, portal…)", type: "textarea" },
  { key: "evidenceAvailable", label: "What evidence do you have?", type: "textarea" },
];

export function maskValue(value: string | undefined): string {
  if (!value) return "";
  const trimmed = value.trim();
  if (trimmed.length <= 4) return "•".repeat(trimmed.length);
  return `${"•".repeat(trimmed.length - 4)}${trimmed.slice(-4)}`;
}
