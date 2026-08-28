"use client";

import { useState } from "react";
import type { ComplaintRecord } from "@/lib/types";
import { OFFICIAL_PORTAL_URL, officialSubmissionAvailable } from "@/lib/portal";

export default function OfficialFilingPanel({
  complaint,
  onChanged,
}: {
  complaint: ComplaintRecord;
  onChanged: () => void;
}) {
  const [ackNumber, setAckNumber] = useState(complaint.officialAckNumber ?? "");
  const [ackDate, setAckDate] = useState(complaint.officialAckDate ?? "");
  const [authority, setAuthority] = useState(complaint.officialAuthority ?? "National Cyber Crime Reporting Portal");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const canFile = complaint.internalStatus === "APPROVED" || Boolean(complaint.officialAckNumber);
  const automated = officialSubmissionAvailable();

  async function saveAck() {
    setSaving(true);
    setMessage(null);
    const res = await fetch(`/api/complaints/${complaint.id}/official-ack`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ackNumber, ackDate, authority }),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setMessage(data.error || "Could not save the acknowledgment.");
      return;
    }
    setMessage("Official acknowledgment recorded.");
    onChanged();
  }

  if (!canFile) {
    return (
      <div className="card p-5">
        <p className="text-sm text-muted">
          Approve your complaint draft in the &quot;Draft &amp; Approve&quot; tab first — official
          filing unlocks once you have explicitly approved the complaint.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="card p-5">
        <p className="font-medium mb-2">OFFICIAL PORTAL FILING</p>
        <p className="text-sm text-muted">
          {automated
            ? "An authorized integration is configured for automated submission."
            : "There is no authorized, technically-supported submission API for the National Cyber Crime Reporting Portal available to BharatLegal AI. BharatLegal AI does not — and will not — submit complaints on your behalf by any unauthorized means (no scraping, no CAPTCHA bypass, no automation of the government site). You file directly on the official portal yourself, using the details BharatLegal AI has prepared."}
        </p>
      </div>

      <div className="card p-5">
        <p className="font-medium mb-3">Step 1 — Open the official portal</p>
        <a
          href={OFFICIAL_PORTAL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-gold inline-block rounded-md px-5 py-2.5 font-medium"
        >
          Open cybercrime.gov.in
        </a>
      </div>

      <div className="card p-5">
        <p className="font-medium mb-3">Step 2 — Fields you will need there</p>
        <p className="text-sm text-muted mb-3">
          The official portal has its own form. Use your approved draft (Draft &amp; Approve tab) and
          the details below to fill it in yourself:
        </p>
        <ul className="text-sm list-disc list-inside space-y-1">
          <li>Complainant name, mobile, email, state and district</li>
          <li>Category of cybercrime and date/time of incident</li>
          <li>Transaction ID / UPI ID / amount, if a financial fraud</li>
          <li>Your uploaded evidence — download each file from the Evidence Center tab first</li>
        </ul>
      </div>

      <div className="card p-5">
        <p className="font-medium mb-3">Step 3 — After you submit on the official portal</p>
        <p className="text-sm text-muted mb-4">
          Enter the acknowledgment/complaint number exactly as the official portal shows it. This is
          kept clearly separate from your BharatLegal ID — BharatLegal AI never invents this number.
        </p>
        {message && <p className="text-sm text-success mb-3">{message}</p>}
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium mb-1">Official acknowledgment number</label>
            <input
              value={ackNumber}
              onChange={(e) => setAckNumber(e.target.value)}
              className="w-full rounded-md border border-border px-3 py-2 text-sm"
              placeholder="As shown on cybercrime.gov.in"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Submission date</label>
            <input
              type="date"
              value={ackDate}
              onChange={(e) => setAckDate(e.target.value)}
              className="w-full rounded-md border border-border px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium mb-1">Authority (if shown)</label>
            <input
              value={authority}
              onChange={(e) => setAuthority(e.target.value)}
              className="w-full rounded-md border border-border px-3 py-2 text-sm"
            />
          </div>
        </div>
        <button onClick={saveAck} disabled={saving || !ackNumber || !ackDate} className="mt-4 btn-gold rounded-md px-5 py-2.5 font-medium">
          {saving ? "Saving…" : "Save official acknowledgment"}
        </button>
      </div>

      <div className="rounded-lg border border-border bg-surface-muted p-5 text-sm">
        <p className="font-medium mb-1">BharatLegal ID: {complaint.bharatlegalId}</p>
        <p>
          Official acknowledgment: {complaint.officialAckNumber ? (
            <span className="font-medium">{complaint.officialAckNumber}</span>
          ) : (
            <span className="text-muted">Not yet available</span>
          )}
        </p>
      </div>
    </div>
  );
}
