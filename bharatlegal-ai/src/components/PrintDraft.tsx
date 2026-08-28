"use client";

import { useEffect } from "react";

export default function PrintDraft({ bharatlegalId, text }: { bharatlegalId: string; text: string }) {
  useEffect(() => {
    const t = setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-8 py-10 print:px-0 print:py-0">
      <div className="mb-4 print:hidden">
        <button onClick={() => window.print()} className="btn-gold rounded-md px-4 py-2 text-sm font-medium">
          Print / Save as PDF
        </button>
      </div>
      <p className="text-xs text-muted mb-4 print:hidden">
        Reference: {bharatlegalId}. Use your browser&apos;s print dialog and choose &quot;Save as PDF&quot;.
      </p>
      <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{text}</pre>
    </div>
  );
}
