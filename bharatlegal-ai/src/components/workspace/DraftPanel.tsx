"use client";

import { useState } from "react";
import Link from "next/link";
import type { ComplaintRecord, ValidationResult } from "@/lib/types";

const CHECKLIST_GROUPS: { key: keyof ValidationResult; label: string }[] = [
  { key: "missingInformation", label: "Missing information" },
  { key: "missingDocuments", label: "Missing documents" },
  { key: "invalidFormat", label: "Invalid format" },
  { key: "duplicateInformation", label: "Duplicate information" },
  { key: "inconsistentDates", label: "Inconsistent dates" },
];

export default function DraftPanel({
  complaint,
  validation,
  onChanged,
}: {
  complaint: ComplaintRecord;
  validation: ValidationResult;
  onChanged: () => void;
}) {
  const [draftText, setDraftText] = useState(complaint.draftText ?? "");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const locked = complaint.internalStatus === "APPROVED" || Boolean(complaint.officialAckNumber);

  async function generate() {
    setBusy(true);
    setMessage(null);
    const res = await fetch(`/api/complaints/${complaint.id}/draft`, { method: "POST" });
    setBusy(false);
    if (!res.ok) {
      setMessage("Could not generate the draft. Please try again.");
      return;
    }
    const data = await res.json();
    setDraftText(data.draftText);
    onChanged();
  }

  async function saveEdits() {
    setBusy(true);
    setMessage(null);
    const res = await fetch(`/api/complaints/${complaint.id}/draft`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: draftText }),
    });
    setBusy(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setMessage(data.error || "Could not save your edits.");
      return;
    }
    setEditing(false);
    setMessage("Draft saved.");
    onChanged();
  }

  async function approve() {
    if (!confirm("Approve this complaint? You are confirming everything in the draft is accurate to your knowledge.")) return;
    setBusy(true);
    setMessage(null);
    const res = await fetch(`/api/complaints/${complaint.id}/approve`, { method: "POST" });
    setBusy(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setMessage(data.error || "Could not approve this complaint.");
      return;
    }
    setMessage("Approved. You can now proceed to Official Portal Filing.");
    onChanged();
  }

  const hasIssues = CHECKLIST_GROUPS.some((g) => (validation[g.key] as string[]).length > 0);

  return (
    <div className="space-y-6">
      <div className="card p-5">
        <p className="font-medium mb-3">AI validation checklist</p>
        <p className={`font-semibold mb-3 ${validation.ready ? "text-success" : "text-emergency"}`}>
          {validation.ready ? "READY FOR REVIEW" : "PLEASE COMPLETE THESE ITEMS"}
        </p>
        {!hasIssues && validation.ready ? (
          <p className="text-sm text-muted">Everything required has been provided.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {CHECKLIST_GROUPS.map((g) => {
              const items = validation[g.key] as string[];
              if (items.length === 0) return null;
              return (
                <li key={g.key}>
                  <p className="font-medium">{g.label}</p>
                  <ul className="list-disc list-inside text-muted">
                    {items.map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="font-medium">Complaint draft</p>
          {!locked && (
            <button onClick={generate} disabled={busy} className="btn-secondary rounded-md px-3 py-1.5 text-sm">
              {complaint.draftText ? "Regenerate from details" : "Generate draft"}
            </button>
          )}
        </div>

        {!draftText ? (
          <p className="text-sm text-muted">No draft yet. Fill in the Details tab, then generate one here.</p>
        ) : editing && !locked ? (
          <textarea
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            rows={18}
            className="w-full rounded-md border border-border px-3 py-2 text-sm font-mono"
          />
        ) : (
          <pre className="whitespace-pre-wrap text-sm bg-surface-muted rounded-md p-4 border border-border">
            {draftText}
          </pre>
        )}

        {message && <p className="text-sm text-muted mt-3">{message}</p>}

        <div className="flex flex-wrap gap-2 mt-4">
          {!locked && draftText && !editing && (
            <button onClick={() => setEditing(true)} className="btn-secondary rounded-md px-4 py-2 text-sm font-medium">
              Edit
            </button>
          )}
          {!locked && editing && (
            <button onClick={saveEdits} disabled={busy} className="btn-secondary rounded-md px-4 py-2 text-sm font-medium">
              Save
            </button>
          )}
          {draftText && (
            <Link
              href={`/complaints/${complaint.id}/print`}
              target="_blank"
              className="btn-secondary rounded-md px-4 py-2 text-sm font-medium"
            >
              Download / Print PDF
            </Link>
          )}
          {!locked && draftText && (
            <button
              onClick={approve}
              disabled={busy || !validation.ready}
              className="btn-gold rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50"
            >
              Approve &amp; Submit
            </button>
          )}
          {locked && <span className="text-sm text-success font-medium self-center">Approved ✓</span>}
        </div>
        {!validation.ready && draftText && !locked && (
          <p className="text-xs text-muted mt-2">
            Complete the checklist above before you can approve this complaint.
          </p>
        )}
      </div>
    </div>
  );
}
