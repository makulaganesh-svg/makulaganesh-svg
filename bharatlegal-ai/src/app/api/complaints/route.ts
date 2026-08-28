import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { generateId, nextBharatLegalId } from "@/lib/ids";
import { requireSession } from "@/lib/api-guard";
import { listComplaintsForUser } from "@/lib/repo";
import { categoryLabelOrOther } from "@/lib/extract";
import { redactSensitive } from "@/lib/redact";
import { logAudit } from "@/lib/audit";
import { extractFacts } from "@/lib/ai";
import type { CategorySlug } from "@/lib/types";

const schema = z.object({
  category: z.string().min(1),
  description: z.string().trim().max(8000).optional().default(""),
});

export async function POST(req: NextRequest) {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const requestedCategory = parsed.data.category as CategorySlug;
  const { text: description, redacted } = redactSensitive(parsed.data.description);

  let category = categoryLabelOrOther(requestedCategory);
  let facts = {};
  if (description) {
    const extraction = await extractFacts(description);
    facts = extraction.facts;
    if (requestedCategory === "other" || !requestedCategory) {
      category = extraction.suggestedCategory;
    }
  }

  const db = getDb();
  const id = generateId();
  const bharatlegalId = nextBharatLegalId();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO complaints (id, bharatlegal_id, user_id, category, raw_description, facts_json, internal_status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 'DRAFT_CREATED', ?, ?)`
  ).run(id, bharatlegalId, auth.session.userId, category, description || null, JSON.stringify(facts), now, now);

  logAudit({ userId: auth.session.userId, action: "complaint_created", target: id });

  return NextResponse.json({ id, bharatlegalId, redacted });
}

export async function GET() {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;
  const complaints = listComplaintsForUser(auth.session.userId);
  return NextResponse.json({ complaints });
}
