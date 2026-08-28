import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/api-guard";
import { extractFacts } from "@/lib/ai";
import { redactSensitive } from "@/lib/redact";

const schema = z.object({ text: z.string().trim().min(1).max(8000) });

export async function POST(req: NextRequest) {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please provide some text to analyze." }, { status: 400 });
  }

  const { text, redacted } = redactSensitive(parsed.data.text);
  const result = await extractFacts(text);

  return NextResponse.json({ ...result, redacted });
}
