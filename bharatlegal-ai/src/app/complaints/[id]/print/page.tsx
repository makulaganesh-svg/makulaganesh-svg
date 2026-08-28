import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getComplaintById } from "@/lib/repo";
import PrintDraft from "@/components/PrintDraft";

export default async function PrintPage({ params }: PageProps<"/complaints/[id]/print">) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect(`/login?next=/complaints/${id}/print`);

  const complaint = getComplaintById(id);
  if (!complaint || complaint.userId !== session.userId) notFound();
  if (!complaint.draftText) redirect(`/complaints/${id}`);

  return <PrintDraft bharatlegalId={complaint.bharatlegalId} text={complaint.draftText} />;
}
