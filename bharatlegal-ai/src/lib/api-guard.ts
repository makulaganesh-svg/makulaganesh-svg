import { NextResponse } from "next/server";
import { getSession, type SessionPayload } from "./auth";
import { getComplaintById } from "./repo";
import type { ComplaintRecord } from "./types";

export async function requireSession(): Promise<
  { session: SessionPayload } | { error: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return { error: NextResponse.json({ error: "Please log in to continue." }, { status: 401 }) };
  }
  return { session };
}

/** Ownership check so one user can never read or modify another user's complaint (IDOR guard). */
export async function requireOwnedComplaint(
  complaintId: string
): Promise<{ session: SessionPayload; complaint: ComplaintRecord } | { error: NextResponse }> {
  const result = await requireSession();
  if ("error" in result) return result;

  const complaint = getComplaintById(complaintId);
  if (!complaint || complaint.userId !== result.session.userId) {
    return { error: NextResponse.json({ error: "Complaint not found." }, { status: 404 }) };
  }
  return { session: result.session, complaint };
}
