"use client";

import { useState } from "react";
import Link from "next/link";
import type { ComplaintRecord, EvidenceRecord, StatusUpdateRecord } from "@/lib/types";
import { getCategory } from "@/lib/categories";

export default function AdvocatePanel({
  complaint,
  evidence,
  statusUpdates,
}: {
  complaint: ComplaintRecord;
  evidence: EvidenceRecord[];
  statusUpdates: StatusUpdateRecord[];
}) {
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [preferredTime, setPreferredTime] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeEvidence = evidence.filter((e) => !e.deleted);
  const category = getCategory(complaint.category);

  async function submit() {
    setError(null);
    setSaving(true);
    const res = await fetch(`/api/complaints/${complaint.id}/advocate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ contactName, contactPhone, preferredTime, message }),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not submit your request.");
      return;
    }
    setSent(true);
  }

  return (
    <div className="space-y-6">
      <div className="card p-5">
        <p className="font-medium mb-2">Advocate-ready case summary</p>
        <p className="text-xs text-muted mb-3">
          This is a private summary for a lawyer&apos;s reference, generated only from what you provided.
        </p>
        <div className="text-sm bg-surface-muted rounded-md p-4 border border-border space-y-1">
          <p><span className="font-medium">BharatLegal ID:</span> {complaint.bharatlegalId}</p>
          <p><span className="font-medium">Category:</span> {category?.label ?? complaint.category}</p>
          <p><span className="font-medium">Incident:</span> {complaint.facts.whatHappened || "Not provided"}</p>
          <p><span className="font-medium">Financial loss:</span> {complaint.facts.amountInvolved ? `₹${complaint.facts.amountInvolved}` : "Not applicable / not provided"}</p>
          <p><span className="font-medium">Evidence items:</span> {activeEvidence.length}</p>
          <p><span className="font-medium">Official acknowledgment:</span> {complaint.officialAckNumber ?? "Not yet available"}</p>
          <p><span className="font-medium">Timeline entries:</span> {statusUpdates.length}</p>
        </div>
        {complaint.draftText && (
          <Link
            href={`/complaints/${complaint.id}/print`}
            target="_blank"
            className="inline-block mt-3 btn-secondary rounded-md px-4 py-2 text-sm font-medium"
          >
            Download full summary (PDF)
          </Link>
        )}
      </div>

      <div className="card p-5">
        <p className="font-medium mb-2">Request advocate contact</p>
        <p className="text-xs text-muted mb-3">
          This only sends a request for someone to reach out — it does not create legal
          representation. No advocate represents you until you separately engage one.
        </p>
        {sent ? (
          <p className="text-sm text-success">
            Request received. This does not itself create any advocate-client relationship — you will
            be contacted to discuss engaging one.
          </p>
        ) : (
          <div className="space-y-3">
            {error && <p className="text-sm text-emergency">{error}</p>}
            <input
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-md border border-border px-3 py-2 text-sm"
            />
            <input
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="10-digit mobile number"
              className="w-full rounded-md border border-border px-3 py-2 text-sm"
            />
            <input
              value={preferredTime}
              onChange={(e) => setPreferredTime(e.target.value)}
              placeholder="Preferred time to be contacted (optional)"
              className="w-full rounded-md border border-border px-3 py-2 text-sm"
            />
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Anything specific you'd like to mention (optional)"
              rows={3}
              className="w-full rounded-md border border-border px-3 py-2 text-sm"
            />
            <button onClick={submit} disabled={saving || !contactName || !contactPhone} className="btn-gold rounded-md px-5 py-2.5 font-medium">
              {saving ? "Sending…" : "Get Legal Help"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
