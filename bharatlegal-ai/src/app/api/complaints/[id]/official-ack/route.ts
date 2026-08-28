import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireOwnedComplaint } from "@/lib/api-guard";
import { recordOfficialAck, addStatusUpdate } from "@/lib/repo";
import { logAudit } from "@/lib/audit";

const schema = z.object({
  ackNumber: z.string().trim().min(3).max(80),
  ackDate: z.string().trim().min(1).max(40),
  authority: z.string().trim().max(200).optional().default("National Cyber Crime Reporting Portal"),
});

export async function POST(req: NextRequest, ctx: RouteContext<"/api/complaints/[id]/official-ack">) {
  const { id } = await ctx.params;
  const auth = await requireOwnedComplaint(id);
  if ("error" in auth) return auth.error;

  if (auth.complaint.internalStatus !== "APPROVED" && !auth.complaint.officialAckNumber) {
    return NextResponse.json(
      { error: "Approve the complaint draft before recording an official acknowledgment." },
      { status: 400 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter the acknowledgment number and date exactly as shown on the official portal." }, { status: 400 });
  }

  const { ackNumber, ackDate, authority } = parsed.data;
  recordOfficialAck(id, ackNumber, ackDate, authority);
  addStatusUpdate(
    id,
    "internal",
    "FILED_ON_OFFICIAL_PORTAL",
    `Complainant recorded official acknowledgment ${ackNumber} dated ${ackDate}, self-reported (not verified by BharatLegal AI).`
  );
  logAudit({ userId: auth.session.userId, action: "official_ack_recorded", target: id });

  return NextResponse.json({ ok: true });
}
