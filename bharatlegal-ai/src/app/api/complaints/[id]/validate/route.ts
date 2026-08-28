import { NextResponse } from "next/server";
import { requireOwnedComplaint } from "@/lib/api-guard";
import { listEvidence } from "@/lib/repo";
import { validateComplaint } from "@/lib/validation";

export async function GET(_req: Request, ctx: RouteContext<"/api/complaints/[id]/validate">) {
  const { id } = await ctx.params;
  const auth = await requireOwnedComplaint(id);
  if ("error" in auth) return auth.error;

  const evidenceCount = listEvidence(id).filter((e) => !e.deleted).length;
  const validation = validateComplaint(auth.complaint, evidenceCount);
  return NextResponse.json({ validation });
}
