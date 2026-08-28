"use client";

import { useRef, useState } from "react";
import type { EvidenceRecord } from "@/lib/types";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function EvidencePanel({
  complaintId,
  evidence,
  onChanged,
}: {
  complaintId: string;
  evidence: EvidenceRecord[];
  onChanged: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [description, setDescription] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const active = evidence.filter((e) => !e.deleted);

  async function upload() {
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setError("Choose a file first.");
      return;
    }
    setError(null);
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    form.append("description", description);
    const res = await fetch(`/api/complaints/${complaintId}/evidence`, { method: "POST", body: form });
    setUploading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Upload failed.");
      return;
    }
    setDescription("");
    if (fileRef.current) fileRef.current.value = "";
    onChanged();
  }

  async function remove(evidenceId: string) {
    if (!confirm("Permanently delete this evidence file? This cannot be undone.")) return;
    const res = await fetch(`/api/complaints/${complaintId}/evidence/${evidenceId}`, { method: "DELETE" });
    if (res.ok) onChanged();
  }

  return (
    <div className="space-y-6">
      <div className="card p-5">
        <p className="font-medium mb-3">Upload evidence</p>
        <p className="text-xs text-muted mb-3">
          Screenshots, bank statements, UPI receipts, SMS/email exports, chat records, call records
          you legally obtained, or documents. Originals are encrypted and kept unmodified — never
          edited after upload.
        </p>
        <input ref={fileRef} type="file" className="text-sm" />
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description (e.g. 'UPI transaction receipt, 12 Aug')"
          className="mt-2 w-full rounded-md border border-border px-3 py-2 text-sm"
        />
        {error && <p className="text-sm text-emergency mt-2">{error}</p>}
        <button onClick={upload} disabled={uploading} className="mt-3 btn-gold rounded-md px-4 py-2 text-sm font-medium">
          {uploading ? "Uploading…" : "Upload"}
        </button>
      </div>

      <div className="space-y-3">
        {active.length === 0 && <p className="text-sm text-muted">No evidence uploaded yet.</p>}
        {active.map((e) => (
          <div key={e.id} className="card p-4 flex items-start justify-between gap-4">
            <div>
              <p className="font-medium">EVIDENCE {String(e.seqNo).padStart(2, "0")} — {e.filename}</p>
              <p className="text-xs text-muted mt-1">
                {e.mimeType} · {formatSize(e.sizeBytes)} · Uploaded {new Date(e.uploadedAt).toLocaleString("en-IN")}
              </p>
              {e.description && <p className="text-sm mt-1">{e.description}</p>}
            </div>
            <div className="flex flex-col gap-2 shrink-0">
              <a
                href={`/api/complaints/${complaintId}/evidence/${e.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary rounded-md px-3 py-1.5 text-xs text-center"
              >
                View
              </a>
              <button onClick={() => remove(e.id)} className="text-xs text-emergency underline">
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
