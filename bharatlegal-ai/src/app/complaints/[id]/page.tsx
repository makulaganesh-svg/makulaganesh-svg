import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getComplaintById, listEvidence, listStatusUpdates } from "@/lib/repo";
import { validateComplaint } from "@/lib/validation";
import ComplaintWorkspace from "@/components/ComplaintWorkspace";

export default async function ComplaintPage({ params }: PageProps<"/complaints/[id]">) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect(`/login?next=/complaints/${id}`);

  const complaint = getComplaintById(id);
  if (!complaint || complaint.userId !== session.userId) notFound();

  const evidence = listEvidence(id);
  const statusUpdates = listStatusUpdates(id);
  const validation = validateComplaint(complaint, evidence.filter((e) => !e.deleted).length);

  return (
    <ComplaintWorkspace
      complaint={complaint}
      evidence={evidence}
      statusUpdates={statusUpdates}
      validation={validation}
    />
  );
}
