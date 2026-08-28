export default function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface-muted print:hidden">
      <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted space-y-3">
        <p className="font-medium text-foreground">
          BharatLegal AI will never ask for your UPI PIN, ATM PIN, CVV, banking password or OTP.
          No one legitimate ever needs these to help you.
        </p>
        <p>
          BharatLegal AI provides legal information and complaint-drafting assistance only. It does
          not guarantee investigation, recovery of funds, arrest, conviction or compensation, and it
          does not invent legal sections, case numbers, authorities or official responses. Please
          verify all information through the official cybercrime authority (
          <a href="https://cybercrime.gov.in/" target="_blank" rel="noopener noreferrer" className="underline">
            cybercrime.gov.in
          </a>
          ) or a qualified advocate.
        </p>
        <p className="text-xs">
          © {new Date().getFullYear()} BharatLegal AI · Cyber Crime Complaint Center
        </p>
      </div>
    </footer>
  );
}
