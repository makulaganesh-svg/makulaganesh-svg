import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireOwnedComplaint } from "@/lib/api-guard";
import { addStatusUpdate, listStatusUpdates } from "@/lib/repo";
import { redactSensitive } from "@/lib/redact";
import { logAudit } from "@/lib/audit";

const schema = z.object({ note: z.string().trim().min(1).max(1000) });

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/complaints/[id]/status">) {
  const { id } = await ctx.params;
  const auth = await requireOwnedComplaint(id);
  if ("error" in auth) return auth.error;
  return NextResponse.json({ statusUpdates: listStatusUpdates(id) });
}

/**
 * Lets a complainant log an update they personally received from the portal,
 * bank or police (e.g. "Portal shows: Under Process"). This is always
 * self-reported and unverified by BharatLegal AI — never treat it as an
 * authoritative, automatically-fetched official status.
 */
export async function POST(req: NextRequest, ctx: RouteContext<"/api/complaints/[id]/status">) {
  const { id } = await ctx.params;
  const auth = await requireOwnedComplaint(id);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Please enter an update." }, { status: 400 });

  const { text } = redactSensitive(parsed.data.note);
  addStatusUpdate(id, "official_self_reported", "USER_REPORTED_UPDATE", text);
  logAudit({ userId: auth.session.userId, action: "status_self_reported", target: id });

  return NextResponse.json({ ok: true });
}
