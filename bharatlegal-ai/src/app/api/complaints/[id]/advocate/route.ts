import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireOwnedComplaint } from "@/lib/api-guard";
import { getDb } from "@/lib/db";
import { generateId } from "@/lib/ids";
import { logAudit } from "@/lib/audit";

const schema = z.object({
  contactName: z.string().trim().min(2).max(120),
  contactPhone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  preferredTime: z.string().trim().max(100).optional().default(""),
  message: z.string().trim().max(1000).optional().default(""),
});

export async function POST(req: NextRequest, ctx: RouteContext<"/api/complaints/[id]/advocate">) {
  const { id } = await ctx.params;
  const auth = await requireOwnedComplaint(id);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  }

  getDb()
    .prepare(
      `INSERT INTO advocate_requests (id, complaint_id, user_id, contact_name, contact_phone, preferred_time, message, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      generateId(), id, auth.session.userId,
      parsed.data.contactName, parsed.data.contactPhone, parsed.data.preferredTime, parsed.data.message,
      new Date().toISOString()
    );

  logAudit({ userId: auth.session.userId, action: "advocate_request_created", target: id });

  return NextResponse.json({ ok: true });
}
