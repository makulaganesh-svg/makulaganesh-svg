"use client";

import { useState, type FormEvent, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/start";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, email, phone, password }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Registration failed.");
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="font-display text-3xl mb-2">Create your account</h1>
      <p className="text-muted mb-8">
        We only collect what is needed to draft and track your complaint.
      </p>
      <form onSubmit={onSubmit} className="card p-6 space-y-4">
        {error && <p className="text-sm text-emergency">{error}</p>}
        <div>
          <label className="block text-sm font-medium mb-1">Full name</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-md border border-border px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-md border border-border px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Mobile number (optional)</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit mobile number" className="w-full rounded-md border border-border px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Password</label>
          <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-md border border-border px-3 py-2" />
          <p className="text-xs text-muted mt-1">At least 8 characters. Never reuse a banking password here.</p>
        </div>
        <button disabled={loading} className="btn-primary w-full rounded-md py-2.5 font-medium">
          {loading ? "Creating account…" : "Create account"}
        </button>
        <p className="text-sm text-muted text-center">
          Already registered?{" "}
          <Link href="/login" className="text-gold underline">
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}
