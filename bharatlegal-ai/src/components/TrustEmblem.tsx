/**
 * BharatLegal AI's trust mark: a shield-and-scales motif in gold.
 *
 * Deliberately NOT the Ashoka Emblem / State Emblem of India. Rendering the
 * official State Emblem on a private, non-government product would misuse a
 * protected national symbol and could wrongly suggest government endorsement
 * or affiliation (see the State Emblem of India (Prohibition of Improper Use)
 * Act, 2005) — something this app must never imply, per its own "no invented
 * authority" rule.
 */
export default function TrustEmblem({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="tm-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c9a24a" />
          <stop offset="100%" stopColor="#8f6c22" />
        </linearGradient>
      </defs>
      <path
        d="M24 3 L42 10 V22 C42 33 34.5 41.5 24 45 C13.5 41.5 6 33 6 22 V10 Z"
        fill="none"
        stroke="url(#tm-gold)"
        strokeWidth="2"
      />
      <path d="M24 12 V34" stroke="url(#tm-gold)" strokeWidth="1.6" />
      <path d="M15 16 H33" stroke="url(#tm-gold)" strokeWidth="1.6" />
      <path d="M15 16 L11 24 H19 Z" fill="none" stroke="url(#tm-gold)" strokeWidth="1.4" />
      <path d="M33 16 L29 24 H37 Z" fill="none" stroke="url(#tm-gold)" strokeWidth="1.4" />
      <circle cx="24" cy="9.5" r="2" fill="url(#tm-gold)" />
      <path d="M18 37 H30" stroke="url(#tm-gold)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
