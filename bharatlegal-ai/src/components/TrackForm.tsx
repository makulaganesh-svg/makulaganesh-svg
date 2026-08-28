"use client";

import { useState } from "react";
import Link from "next/link";
import type { ComplaintRecord, StatusUpdateRecord } from "@/lib/types";
import { getCategory } from "@/lib/categories";
import { OFFICIAL_PORTAL_URL, CYBER_FRAUD_HELPLINE } from "@/lib/portal";

export default function TrackForm() {
  const [reference, setReference] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ complaint: ComplaintRecord; statusUpdates: StatusUpdateRecord[] } | null>(null);

  async function search() {
    setError(null);
    setResult(null);
    if (!reference.trim()) return;
    setLoading(true);
    const res = await fetch(`/api/track?reference=${encodeURIComponent(reference.trim())}`);
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Not found.");
      return;
    }
    setResult(await res.json());
  }

  return (
    <div>
      <div className="flex gap-2">
        <input
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder="BL-CYBER-2026-0001 or official acknowledgment number"
          className="flex-1 rounded-md border border-border px-3 py-2 text-sm"
        />
        <button onClick={search} disabled={loading} className="btn-gold rounded-md px-5 py-2 font-medium">
          {loading ? "Searching…" : "Track"}
        </button>
      </div>
      {error && <p className="text-sm text-emergency mt-3">{error}</p>}

      {result && (
        <div className="mt-6 space-y-4">
          <div className="card p-5">
            <p className="text-xs uppercase tracking-wide text-muted">BharatLegal ID</p>
            <p className="font-display text-xl">{result.complaint.bharatlegalId}</p>
            <p className="text-sm text-muted mt-1">
              {getCategory(result.complaint.category)?.label ?? result.complaint.category}
            </p>
          </div>

          <div className="card p-5">
            <p className="font-medium mb-2">Official Status</p>
            {result.complaint.officialAckNumber ? (
              <div className="text-sm space-y-1">
                <p>Acknowledgment Number: <span className="font-medium">{result.complaint.officialAckNumber}</span></p>
                <p>Complaint Date: <span className="font-medium">{result.complaint.officialAckDate}</span></p>
                <p>Authority: <span className="font-medium">{result.complaint.officialAuthority}</span></p>
                <p className="text-muted mt-2">
                  Live status is not retrievable automatically — check{" "}
                  <a href={OFFICIAL_PORTAL_URL} target="_blank" rel="noopener noreferrer" className="underline">
                    {OFFICIAL_PORTAL_URL}
                  </a>{" "}
                  or call {CYBER_FRAUD_HELPLINE}.
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted">Not yet filed on the official portal.</p>
            )}
          </div>

          <Link href={`/complaints/${result.complaint.id}`} className="btn-secondary inline-block rounded-md px-4 py-2 text-sm font-medium">
            Open full case workspace
          </Link>
        </div>
      )}
    </div>
  );
}
