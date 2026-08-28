export type CategorySlug =
  | "upi-fraud"
  | "banking-fraud"
  | "online-scam"
  | "investment-fraud"
  | "card-fraud"
  | "otp-fraud"
  | "phishing"
  | "account-hacking"
  | "identity-theft"
  | "social-media-fraud"
  | "cyber-harassment"
  | "online-blackmail"
  | "ecommerce-fraud"
  | "job-fraud"
  | "loan-app-fraud"
  | "crypto-fraud"
  | "other";

export interface ComplaintFacts {
  fullName?: string;
  mobile?: string;
  email?: string;
  state?: string;
  district?: string;
  incidentDate?: string;
  incidentTime?: string;
  location?: string;
  category?: CategorySlug;
  amountInvolved?: string;
  transactionId?: string;
  upiId?: string;
  bankName?: string;
  accountLast4?: string;
  suspectPhone?: string;
  suspectPlatform?: string;
  suspectInfo?: string;
  whatHappened?: string;
  previousComplaint?: string;
  evidenceAvailable?: string;
}

export type ComplaintStatusValue =
  | "DRAFT_CREATED"
  | "FACTS_COLLECTED"
  | "EVIDENCE_ATTACHED"
  | "READY_FOR_REVIEW"
  | "APPROVED"
  | "FILED_ON_OFFICIAL_PORTAL"
  | "OFFICIAL_ACK_RECORDED";

export interface ComplaintRecord {
  id: string;
  bharatlegalId: string;
  userId: string;
  category: CategorySlug;
  rawDescription: string | null;
  facts: ComplaintFacts;
  draftText: string | null;
  internalStatus: ComplaintStatusValue;
  approvedAt: string | null;
  officialAckNumber: string | null;
  officialAckDate: string | null;
  officialAuthority: string | null;
  officialAckSource: "user_entered" | null;
  createdAt: string;
  updatedAt: string;
}

export interface EvidenceRecord {
  id: string;
  complaintId: string;
  seqNo: number;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  description: string;
  sha256: string;
  uploadedAt: string;
  deleted: 0 | 1;
}

export type StatusSource = "internal" | "official_self_reported";

export interface StatusUpdateRecord {
  id: string;
  complaintId: string;
  source: StatusSource;
  stage: string;
  note: string | null;
  createdAt: string;
}

export interface ValidationResult {
  missingInformation: string[];
  missingDocuments: string[];
  invalidFormat: string[];
  duplicateInformation: string[];
  inconsistentDates: string[];
  ready: boolean;
}
