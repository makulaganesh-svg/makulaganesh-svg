import { NextResponse } from "next/server";
import { destroySession, getSession } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function POST() {
  const session = await getSession();
  await destroySession();
  if (session) logAudit({ userId: session.userId, action: "logout" });
  return NextResponse.json({ ok: true });
}
