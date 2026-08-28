import Link from "next/link";
import { getSession } from "@/lib/auth";
import LoginGate from "@/components/LoginGate";
import { listComplaintsForUser, listEvidence } from "@/lib/repo";
import { getCategory } from "@/lib/categories";

export default async function CasesPage() {
  const session = await getSession();
  if (!session) return <LoginGate next="/cases" />;

  const complaints = listComplaintsForUser(session.userId);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display text-3xl">My Cyber Complaints</h1>
        <Link href="/start" className="btn-gold rounded-md px-4 py-2 text-sm font-medium">
          + New Complaint
        </Link>
      </div>

      {complaints.length === 0 ? (
        <p className="text-muted">You haven&apos;t started a complaint yet.</p>
      ) : (
        <div className="space-y-4">
          {complaints.map((c) => {
            const evidenceCount = listEvidence(c.id).filter((e) => !e.deleted).length;
            return (
              <Link
                key={c.id}
                href={`/complaints/${c.id}`}
                className="card p-5 flex flex-wrap items-center justify-between gap-4 hover:border-gold transition-colors"
              >
                <div>
                  <p className="font-medium">{c.bharatlegalId}</p>
                  <p className="text-sm text-muted">
                    {getCategory(c.category)?.label ?? c.category} · Filed {new Date(c.createdAt).toLocaleDateString("en-IN")}
                  </p>
                </div>
                <div className="text-sm text-right">
                  <p>{c.facts.amountInvolved ? `₹${c.facts.amountInvolved}` : "—"}</p>
                  <p className="text-muted">{evidenceCount} evidence file{evidenceCount === 1 ? "" : "s"}</p>
                </div>
                <div className="text-sm text-right">
                  <p className="font-medium">{c.internalStatus.replaceAll("_", " ")}</p>
                  <p className="text-muted">
                    {c.officialAckNumber ? `Ack: ${c.officialAckNumber}` : "No official ack yet"}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
