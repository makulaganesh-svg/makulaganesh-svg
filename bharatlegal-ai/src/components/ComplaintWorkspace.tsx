"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type {
  ComplaintRecord,
  EvidenceRecord,
  StatusUpdateRecord,
  ValidationResult,
} from "@/lib/types";
import { getCategory, isFinancialCategory } from "@/lib/categories";
import EmergencyAlert from "./EmergencyAlert";
import DetailsPanel from "./workspace/DetailsPanel";
import EvidencePanel from "./workspace/EvidencePanel";
import DraftPanel from "./workspace/DraftPanel";
import OfficialFilingPanel from "./workspace/OfficialFilingPanel";
import StatusPanel from "./workspace/StatusPanel";
import AdvocatePanel from "./workspace/AdvocatePanel";

type Tab = "details" | "evidence" | "draft" | "filing" | "status" | "advocate";

const TABS: { key: Tab; label: string }[] = [
  { key: "details", label: "Details" },
  { key: "evidence", label: "Evidence Center" },
  { key: "draft", label: "Draft & Approve" },
  { key: "filing", label: "Official Portal Filing" },
  { key: "status", label: "Status" },
  { key: "advocate", label: "Get Legal Help" },
];

export default function ComplaintWorkspace({
  complaint,
  evidence,
  statusUpdates,
  validation,
}: {
  complaint: ComplaintRecord;
  evidence: EvidenceRecord[];
  statusUpdates: StatusUpdateRecord[];
  validation: ValidationResult;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("details");
  const category = getCategory(complaint.category);

  function refresh() {
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted">BharatLegal ID</p>
          <h1 className="font-display text-2xl">{complaint.bharatlegalId}</h1>
        </div>
        <div className="text-right">
          <p className="text-xs uppercase tracking-wide text-muted">Category</p>
          <p className="font-medium">{category?.label ?? complaint.category}</p>
        </div>
      </div>
      <p className="text-sm text-muted mb-6">
        Internal status: <span className="font-medium text-foreground">{complaint.internalStatus.replaceAll("_", " ")}</span>
        {complaint.officialAckNumber && (
          <>
            {" "}· Official acknowledgment:{" "}
            <span className="font-medium text-foreground">{complaint.officialAckNumber}</span>
          </>
        )}
      </p>

      {isFinancialCategory(complaint.category) && !complaint.officialAckNumber && <EmergencyAlert />}

      <div className="flex flex-wrap gap-1 border-b border-border mb-6">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3 py-2 text-sm font-medium border-b-2 -mb-px ${
              tab === t.key ? "border-gold text-gold" : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "details" && (
        <DetailsPanel complaint={complaint} onSaved={refresh} />
      )}
      {tab === "evidence" && (
        <EvidencePanel complaintId={complaint.id} evidence={evidence} onChanged={refresh} />
      )}
      {tab === "draft" && (
        <DraftPanel complaint={complaint} validation={validation} onChanged={refresh} />
      )}
      {tab === "filing" && (
        <OfficialFilingPanel complaint={complaint} onChanged={refresh} />
      )}
      {tab === "status" && (
        <StatusPanel complaint={complaint} statusUpdates={statusUpdates} onChanged={refresh} />
      )}
      {tab === "advocate" && (
        <AdvocatePanel complaint={complaint} evidence={evidence} statusUpdates={statusUpdates} />
      )}
    </div>
  );
}
