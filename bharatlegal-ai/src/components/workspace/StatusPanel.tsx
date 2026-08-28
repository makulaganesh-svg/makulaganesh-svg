"use client";

import { useState } from "react";
import type { ComplaintRecord, StatusUpdateRecord } from "@/lib/types";
import { OFFICIAL_PORTAL_URL, CYBER_FRAUD_HELPLINE } from "@/lib/portal";

const INTERNAL_STAGE_LABELS: Record<string, string> = {
  DRAFT_CREATED: "Complaint Created",
  FACTS_COLLECTED: "Facts Collected",
  EVIDENCE_ATTACHED: "Evidence Attached",
  READY_FOR_REVIEW: "Ready for Review",
  APPROVED: "Approved by You",
  FILED_ON_OFFICIAL_PORTAL: "Filed on Official Portal",
  USER_REPORTED_UPDATE: "Self-Reported Update",
};

export default function StatusPanel({
  complaint,
  statusUpdates,
  onChanged,
}: {
  complaint: ComplaintRecord;
  statusUpdates: StatusUpdateRecord[];
  onChanged: () => void;
}) {
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const internalUpdates = statusUpdates.filter((s) => s.source === "internal");
  const selfReported = statusUpdates.filter((s) => s.source === "official_self_reported");

  async function submitNote() {
    if (!note.trim()) return;
    setSaving(true);
    await fetch(`/api/complaints/${complaint.id}/status`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ note }),
    });
    setSaving(false);
    setNote("");
    onChanged();
  }

  return (
    <div className="space-y-6">
      <div className="card p-5">
        <p className="font-medium mb-2">Official Status</p>
        {complaint.officialAckNumber ? (
          <div className="text-sm space-y-1">
            <p>Acknowledgment Number: <span className="font-medium">{complaint.officialAckNumber}</span></p>
            <p>Complaint Date: <span className="font-medium">{complaint.officialAckDate}</span></p>
            <p>Authority: <span className="font-medium">{complaint.officialAuthority}</span></p>
            <p className="text-muted mt-2">
              BharatLegal AI cannot automatically retrieve live status from the official portal — there
              is no authorized status API available. Check current status yourself at{" "}
              <a href={OFFICIAL_PORTAL_URL} target="_blank" rel="noopener noreferrer" className="underline">
                {OFFICIAL_PORTAL_URL}
              </a>{" "}
              using this acknowledgment number, or call {CYBER_FRAUD_HELPLINE}.
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted">
            No official acknowledgment recorded yet. File on the official portal from the &quot;Official
            Portal Filing&quot; tab, then come back and enter your acknowledgment number here.
          </p>
        )}
      </div>

      <div className="card p-5">
        <p className="font-medium mb-3">BharatLegal AI Internal Status</p>
        <ol className="space-y-2 text-sm">
          {internalUpdates.map((u) => (
            <li key={u.id} className="flex gap-3">
              <span className="text-gold">●</span>
              <span>
                <span className="font-medium">{INTERNAL_STAGE_LABELS[u.stage] ?? u.stage}</span>{" "}
                <span className="text-muted">— {new Date(u.createdAt).toLocaleString("en-IN")}</span>
                {u.note && <span className="block text-muted">{u.note}</span>}
              </span>
            </li>
          ))}
          {internalUpdates.length === 0 && <p className="text-muted">No internal updates yet.</p>}
        </ol>
      </div>

      <div className="card p-5">
        <p className="font-medium mb-2">Log an update you received (self-reported)</p>
        <p className="text-xs text-muted mb-3">
          If the portal, your bank or the police give you an update, you can log it here for your own
          record. This is stored exactly as you type it — BharatLegal AI does not verify or generate
          this on your behalf.
        </p>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          placeholder="e.g. Portal shows: Under Process (checked 28 Aug 2026)"
          className="w-full rounded-md border border-border px-3 py-2 text-sm"
        />
        <button onClick={submitNote} disabled={saving || !note.trim()} className="mt-2 btn-secondary rounded-md px-4 py-2 text-sm font-medium">
          {saving ? "Saving…" : "Add update"}
        </button>
        {selfReported.length > 0 && (
          <ul className="mt-4 space-y-2 text-sm border-t border-border pt-3">
            {selfReported.map((u) => (
              <li key={u.id}>
                <span className="text-xs uppercase tracking-wide text-muted">Self-reported, unverified</span>
                <p>{u.note}</p>
                <span className="text-xs text-muted">{new Date(u.createdAt).toLocaleString("en-IN")}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
