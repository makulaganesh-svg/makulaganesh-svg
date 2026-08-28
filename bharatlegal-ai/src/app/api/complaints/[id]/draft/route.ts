import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireOwnedComplaint } from "@/lib/api-guard";
import { listEvidence, updateComplaintDraft } from "@/lib/repo";
import { buildComplaintDraft } from "@/lib/draft";
import { redactSensitive } from "@/lib/redact";
import { logAudit } from "@/lib/audit";

export async function POST(_req: NextRequest, ctx: RouteContext<"/api/complaints/[id]/draft">) {
  const { id } = await ctx.params;
  const auth = await requireOwnedComplaint(id);
  if ("error" in auth) return auth.error;

  const evidence = listEvidence(id);
  const draftText = buildComplaintDraft(auth.complaint, evidence);
  updateComplaintDraft(id, draftText);
  logAudit({ userId: auth.session.userId, action: "draft_generated", target: id });

  return NextResponse.json({ draftText });
}

const putSchema = z.object({ text: z.string().min(1).max(20000) });

export async function PUT(req: NextRequest, ctx: RouteContext<"/api/complaints/[id]/draft">) {
  const { id } = await ctx.params;
  const auth = await requireOwnedComplaint(id);
  if ("error" in auth) return auth.error;

  if (auth.complaint.internalStatus === "APPROVED" || auth.complaint.officialAckNumber) {
    return NextResponse.json({ error: "This complaint has already been approved and can no longer be edited." }, { status: 409 });
  }

  const body = await req.json().catch(() => null);
  const parsed = putSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid draft text." }, { status: 400 });

  const { text } = redactSensitive(parsed.data.text);
  updateComplaintDraft(id, text);
  logAudit({ userId: auth.session.userId, action: "draft_edited", target: id });

  return NextResponse.json({ ok: true });
}
