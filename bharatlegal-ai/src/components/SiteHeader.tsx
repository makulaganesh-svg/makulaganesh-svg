import Link from "next/link";
import { getSession } from "@/lib/auth";
import TrustEmblem from "./TrustEmblem";
import EmergencyStrip from "./EmergencyStrip";
import LogoutButton from "./LogoutButton";

export default async function SiteHeader() {
  const session = await getSession();

  return (
    <div className="sticky top-0 z-40 print:hidden">
      <EmergencyStrip />
      <header className="bg-white/95 backdrop-blur border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <TrustEmblem />
            <span className="leading-tight">
              <span className="block font-display text-lg tracking-wide">BharatLegal AI</span>
              <span className="block text-[11px] uppercase tracking-[0.18em] text-muted">
                Cyber Crime Complaint Center
              </span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <Link href="/start" className="hover:text-gold">Start Complaint</Link>
            <Link href="/track" className="hover:text-gold">Track Complaint</Link>
            <Link href="/cases" className="hover:text-gold">My Cyber Cases</Link>
          </nav>

          <div className="flex items-center gap-3 text-sm">
            {session ? (
              <>
                <span className="hidden sm:inline text-muted">Hi, {session.name.split(" ")[0]}</span>
                <LogoutButton />
              </>
            ) : (
              <>
                <Link href="/login" className="btn-secondary rounded-md px-3 py-1.5">Log in</Link>
                <Link href="/register" className="btn-gold rounded-md px-3 py-1.5">Sign up</Link>
              </>
            )}
          </div>
        </div>
      </header>
    </div>
  );
}
