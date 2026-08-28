import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";
import { CYBER_FRAUD_HELPLINE, OFFICIAL_PORTAL_URL } from "@/lib/portal";

export default function HomePage() {
  return (
    <div>
      <section className="bg-surface-muted border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 md:py-20">
          <p className="uppercase tracking-[0.2em] text-xs text-gold font-semibold mb-4">
            BharatLegal AI · Cyber Crime Complaint Center
          </p>
          <h1 className="font-display text-4xl md:text-5xl leading-tight max-w-3xl">
            Report Cyber Crime. Protect Your Evidence. Take Action.
          </h1>
          <p className="text-muted mt-5 max-w-2xl text-lg">
            Describe what happened by voice or text. BharatLegal AI helps you organize the facts,
            keep your evidence intact, and prepare a clear complaint you can file with the official
            cybercrime authority.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/start" className="btn-gold rounded-md px-5 py-3 font-medium">
              Start Complaint
            </Link>
            <Link href="/start?voice=1" className="btn-primary rounded-md px-5 py-3 font-medium">
              Voice Complaint
            </Link>
            <Link href="/track" className="btn-secondary rounded-md px-5 py-3 font-medium">
              Track Complaint
            </Link>
          </div>

          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <Link href="/track" className="underline text-muted hover:text-gold">Check Acknowledgment</Link>
            <span className="text-border">·</span>
            <Link href="/start" className="underline text-muted hover:text-gold">Upload Evidence</Link>
            <span className="text-border">·</span>
            <Link href="/cases" className="underline text-muted hover:text-gold">My Cyber Cases</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="flex items-baseline justify-between mb-6">
          <h2 className="font-display text-2xl">What happened to you?</h2>
          <span className="text-sm text-muted">Choose the closest match, or describe it in your own words</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {CATEGORIES.map((c) => (
            <Link
              key={c.slug}
              href={`/start?category=${c.slug}`}
              className="card p-4 hover:border-gold transition-colors group"
            >
              <p className="font-medium group-hover:text-gold">{c.label}</p>
              <p className="text-xs text-muted mt-1">{c.description}</p>
              {c.financial && (
                <span className="inline-block mt-2 text-[10px] uppercase tracking-wide text-emergency font-semibold">
                  Financial fraud
                </span>
              )}
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-emergency-bg border-y border-border">
        <div className="mx-auto max-w-6xl px-4 py-8 text-sm">
          <p className="font-semibold text-emergency">
            If money has just been transferred or you are experiencing financial cyber fraud right now,
            call the official Cyber Fraud Helpline {CYBER_FRAUD_HELPLINE} immediately.
          </p>
          <p className="text-muted mt-1">
            You can also report directly on the official National Cyber Crime Reporting Portal at{" "}
            <a href={OFFICIAL_PORTAL_URL} target="_blank" rel="noopener noreferrer" className="underline">
              {OFFICIAL_PORTAL_URL}
            </a>{" "}
            at any time — you do not need to finish this app first.
          </p>
        </div>
      </section>
    </div>
  );
}
