import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { verifyPassword, createSession } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const schema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email and password." }, { status: 400 });
  }
  const { email, password } = parsed.data;

  const db = getDb();
  const user = db.prepare("SELECT id, name, email, password_hash FROM users WHERE email = ?").get(email) as
    | UserRow
    | undefined;

  const genericError = NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  if (!user) return genericError;

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) {
    logAudit({ userId: user.id, action: "login_failed", ip: req.headers.get("x-forwarded-for") });
    return genericError;
  }

  await createSession({ userId: user.id, name: user.name, email: user.email });
  logAudit({ userId: user.id, action: "login_success", ip: req.headers.get("x-forwarded-for") });

  return NextResponse.json({ ok: true });
}
