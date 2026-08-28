import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireOwnedComplaint } from "@/lib/api-guard";
import { updateComplaintFacts, listEvidence, addStatusUpdate, setComplaintStatus } from "@/lib/repo";
import { redactSensitive } from "@/lib/redact";
import { logAudit } from "@/lib/audit";
import type { ComplaintFacts } from "@/lib/types";

const factsSchema = z
  .object({
    fullName: z.string().max(200),
    mobile: z.string().max(20),
    email: z.string().max(200),
    state: z.string().max(100),
    district: z.string().max(100),
    incidentDate: z.string().max(40),
    incidentTime: z.string().max(20),
    location: z.string().max(300),
    amountInvolved: z.string().max(30),
    transactionId: z.string().max(60),
    upiId: z.string().max(120),
    bankName: z.string().max(120),
    suspectPhone: z.string().max(30),
    suspectPlatform: z.string().max(200),
    suspectInfo: z.string().max(1000),
    whatHappened: z.string().max(8000),
    previousComplaint: z.string().max(1000),
    evidenceAvailable: z.string().max(500),
  })
  .partial();

const bodySchema = z.object({
  category: z.string().min(1),
  facts: factsSchema,
});

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/complaints/[id]">) {
  const { id } = await ctx.params;
  const auth = await requireOwnedComplaint(id);
  if ("error" in auth) return auth.error;

  const evidence = listEvidence(auth.complaint.id);
  return NextResponse.json({ complaint: auth.complaint, evidence });
}

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/complaints/[id]">) {
  const { id } = await ctx.params;
  const auth = await requireOwnedComplaint(id);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid complaint data." }, { status: 400 });
  }

  const cleanFacts: ComplaintFacts = {};
  for (const [key, value] of Object.entries(parsed.data.facts)) {
    if (typeof value === "string" && value.trim().length > 0) {
      const { text } = redactSensitive(value);
      (cleanFacts as Record<string, string>)[key] = text.trim();
    }
  }

  const wasEmpty = Object.keys(auth.complaint.facts).length === 0;
  updateComplaintFacts(id, cleanFacts, parsed.data.category);

  if (wasEmpty && Object.keys(cleanFacts).length > 0) {
    setComplaintStatus(id, "FACTS_COLLECTED");
    addStatusUpdate(id, "internal", "FACTS_COLLECTED", "Complainant details recorded.");
  }

  logAudit({ userId: auth.session.userId, action: "complaint_updated", target: id });

  return NextResponse.json({ ok: true });
}
