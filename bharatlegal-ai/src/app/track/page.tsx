import { getSession } from "@/lib/auth";
import LoginGate from "@/components/LoginGate";
import TrackForm from "@/components/TrackForm";

export default async function TrackPage() {
  const session = await getSession();
  if (!session) return <LoginGate next="/track" />;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="font-display text-3xl mb-2">Track Cyber Complaint</h1>
      <p className="text-muted mb-8">
        Enter your BharatLegal ID or the official acknowledgment number you recorded after filing.
      </p>
      <TrackForm />
    </div>
  );
}
