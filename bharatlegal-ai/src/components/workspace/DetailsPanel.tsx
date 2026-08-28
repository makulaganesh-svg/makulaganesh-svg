"use client";

import { useState } from "react";
import type { ComplaintFacts, ComplaintRecord } from "@/lib/types";
import { CATEGORIES, isFinancialCategory } from "@/lib/categories";
import { FACT_FIELDS, maskValue } from "@/lib/factFields";
import VoiceInput from "../VoiceInput";

export default function DetailsPanel({
  complaint,
  onSaved,
}: {
  complaint: ComplaintRecord;
  onSaved: () => void;
}) {
  const [category, setCategory] = useState(complaint.category);
  const [facts, setFacts] = useState<ComplaintFacts>(complaint.facts);
  const [reveal, setReveal] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [rawText, setRawText] = useState(complaint.rawDescription ?? "");

  function setField(key: keyof ComplaintFacts, value: string) {
    setFacts((f) => ({ ...f, [key]: value }));
  }

  async function analyze() {
    if (!rawText.trim()) return;
    setAnalyzing(true);
    setMessage(null);
    const res = await fetch("/api/classify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: rawText }),
    });
    setAnalyzing(false);
    if (!res.ok) {
      setMessage("Could not analyze the description right now. Please fill the fields manually.");
      return;
    }
    const data = await res.json();
    setFacts((f) => ({ ...f, ...data.facts }));
    setCategory((c) => (c === "other" ? data.suggestedCategory : c));
    setMessage(
      data.redacted
        ? "Some sensitive-looking text (OTP/PIN/CVV pattern) was removed automatically. Fields below were auto-filled from your description — please check every value before saving."
        : "Fields below were auto-filled from your description — please check every value before saving."
    );
  }

  async function save() {
    setSaving(true);
    setMessage(null);
    const res = await fetch(`/api/complaints/${complaint.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ category, facts }),
    });
    setSaving(false);
    if (!res.ok) {
      setMessage("Could not save your details. Please try again.");
      return;
    }
    setMessage("Saved.");
    onSaved();
  }

  const financial = isFinancialCategory(category);

  return (
    <div className="space-y-6">
      <div className="card p-5">
        <label className="block font-medium mb-2">Category</label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as ComplaintRecord["category"])}
          className="w-full rounded-md border border-border px-3 py-2"
        >
          {CATEGORIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <div className="card p-5">
        <label className="block font-medium mb-2">Describe what happened (voice or text)</label>
        <VoiceInput onTranscript={(t) => setRawText((d) => (d ? `${d} ${t}` : t))} />
        <textarea
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          rows={5}
          className="mt-3 w-full rounded-md border border-border px-3 py-2 text-sm"
        />
        <button
          onClick={analyze}
          disabled={analyzing || !rawText.trim()}
          className="mt-3 btn-secondary rounded-md px-4 py-2 text-sm font-medium"
        >
          {analyzing ? "Analyzing…" : "Auto-fill details from this description"}
        </button>
      </div>

      <div className="card p-5 space-y-4">
        <p className="font-medium">Complaint details</p>
        {FACT_FIELDS.filter((f) => financial || !f.financialOnly).map((f) => {
          const value = facts[f.key] ?? "";
          const isMasked = Boolean(f.mask && value && !reveal[f.key]);
          return (
            <div key={f.key}>
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium mb-1">{f.label}</label>
                {f.mask && value && (
                  <button
                    type="button"
                    onClick={() => setReveal((r) => ({ ...r, [f.key]: !r[f.key] }))}
                    className="text-xs text-gold underline"
                  >
                    {reveal[f.key] ? "Hide" : "Show"}
                  </button>
                )}
              </div>
              {f.type === "textarea" ? (
                <textarea
                  value={value}
                  onChange={(e) => setField(f.key, e.target.value)}
                  rows={3}
                  className="w-full rounded-md border border-border px-3 py-2 text-sm"
                />
              ) : (
                <input
                  type={isMasked ? "text" : f.type === "date" || f.type === "time" ? f.type : "text"}
                  value={isMasked ? maskValue(value) : value}
                  readOnly={isMasked}
                  onChange={(e) => setField(f.key, e.target.value)}
                  placeholder={f.placeholder}
                  className="w-full rounded-md border border-border px-3 py-2 text-sm"
                />
              )}
            </div>
          );
        })}
      </div>

      {message && <p className="text-sm text-muted">{message}</p>}

      <button onClick={save} disabled={saving} className="btn-gold rounded-md px-6 py-2.5 font-medium">
        {saving ? "Saving…" : "Save details"}
      </button>
    </div>
  );
}
