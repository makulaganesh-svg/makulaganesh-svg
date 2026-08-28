import Link from "next/link";

export default function LoginGate({ next }: { next: string }) {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <h1 className="font-display text-2xl mb-3">Log in to file a complaint</h1>
      <p className="text-muted mb-8">
        We ask you to sign in first so your complaint, evidence and acknowledgment stay attached to
        your account and no one else can access them.
      </p>
      <div className="flex justify-center gap-3">
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="btn-secondary rounded-md px-5 py-2.5">
          Log in
        </Link>
        <Link href={`/register?next=${encodeURIComponent(next)}`} className="btn-gold rounded-md px-5 py-2.5">
          Create account
        </Link>
      </div>
    </div>
  );
}
