"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CATEGORIES, isFinancialCategory } from "@/lib/categories";
import type { CategorySlug } from "@/lib/types";
import EmergencyAlert from "./EmergencyAlert";
import VoiceInput from "./VoiceInput";

export default function IntakeWizard({
  initialCategory,
  startWithVoice,
}: {
  initialCategory?: string;
  startWithVoice?: boolean;
}) {
  const router = useRouter();
  const [category, setCategory] = useState<CategorySlug | null>(
    (initialCategory as CategorySlug) ?? null
  );
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showEmergency = category ? isFinancialCategory(category) : false;

  const canContinue = useMemo(
    () => Boolean(category) || description.trim().length > 10,
    [category, description]
  );

  async function handleContinue() {
    setError(null);
    if (!canContinue) {
      setError("Choose a category above, or describe what happened in a sentence or two.");
      return;
    }
    setSubmitting(true);
    const res = await fetch("/api/complaints", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ category: category ?? "other", description }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Something went wrong. Please try again.");
      return;
    }
    const data = await res.json();
    router.push(`/complaints/${data.id}`);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl mb-2">Start your complaint</h1>
      <p className="text-muted mb-8">
        Pick the type of cybercrime, or just tell us what happened in your own words — by voice or
        text. You&apos;ll review and confirm every detail before anything is finalized.
      </p>

      {showEmergency && <EmergencyAlert />}

      <div className="card p-5 mb-6">
        <p className="font-medium mb-3">1. Type of cybercrime</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => setCategory(c.slug)}
              className={`text-left rounded-md border px-3 py-2 text-sm transition-colors ${
                category === c.slug
                  ? "border-gold bg-gold-tint font-medium"
                  : "border-border hover:border-gold"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="card p-5 mb-6">
        <p className="font-medium mb-3">2. Tell us what happened</p>
        <VoiceInput autoStart={startWithVoice} onTranscript={(t) => setDescription((d) => (d ? `${d} ${t}` : t))} />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Example: I sent ₹50,000 through UPI to a fake customer-care number and it was a fraud…"
          rows={6}
          className="mt-3 w-full rounded-md border border-border px-3 py-2 text-sm"
        />
        <p className="text-xs text-muted mt-2">
          Never include your UPI PIN, ATM PIN, CVV, OTP or banking password here — BharatLegal AI
          will never ask for them, and anything that looks like one will be automatically removed.
        </p>
      </div>

      {error && <p className="text-sm text-emergency mb-4">{error}</p>}

      <button onClick={handleContinue} disabled={submitting} className="btn-gold rounded-md px-6 py-3 font-medium">
        {submitting ? "Preparing your complaint…" : "Continue"}
      </button>
    </div>
  );
}
