import { NextResponse } from "next/server";
import { requireOwnedComplaint } from "@/lib/api-guard";
import { listEvidence, approveComplaint, addStatusUpdate } from "@/lib/repo";
import { validateComplaint } from "@/lib/validation";
import { logAudit } from "@/lib/audit";

export async function POST(_req: Request, ctx: RouteContext<"/api/complaints/[id]/approve">) {
  const { id } = await ctx.params;
  const auth = await requireOwnedComplaint(id);
  if ("error" in auth) return auth.error;

  if (!auth.complaint.draftText) {
    return NextResponse.json({ error: "Generate the complaint draft before approving." }, { status: 400 });
  }

  const evidenceCount = listEvidence(id).filter((e) => !e.deleted).length;
  const validation = validateComplaint(auth.complaint, evidenceCount);
  if (!validation.ready) {
    return NextResponse.json(
      { error: "This complaint is not ready for review yet. Please complete the missing items first." },
      { status: 400 }
    );
  }

  approveComplaint(id);
  addStatusUpdate(id, "internal", "APPROVED", "Complainant reviewed and explicitly approved this complaint for filing.");
  logAudit({ userId: auth.session.userId, action: "complaint_approved", target: id });

  return NextResponse.json({ ok: true });
}
