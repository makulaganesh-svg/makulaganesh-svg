import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/api-guard";
import { getComplaintByOfficialAck, getComplaintByBharatLegalId, listStatusUpdates } from "@/lib/repo";

export async function GET(req: NextRequest) {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;

  const query = req.nextUrl.searchParams.get("reference")?.trim();
  if (!query) {
    return NextResponse.json({ error: "Enter a reference number." }, { status: 400 });
  }

  const complaint =
    getComplaintByOfficialAck(query) ?? getComplaintByBharatLegalId(query.toUpperCase());

  if (!complaint || complaint.userId !== auth.session.userId) {
    return NextResponse.json(
      { error: "No matching complaint found in your account for that reference." },
      { status: 404 }
    );
  }

  const statusUpdates = listStatusUpdates(complaint.id);
  return NextResponse.json({ complaint, statusUpdates });
}
