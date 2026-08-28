import { getSession } from "@/lib/auth";
import LoginGate from "@/components/LoginGate";
import IntakeWizard from "@/components/IntakeWizard";

export default async function StartPage({
  searchParams,
}: PageProps<"/start">) {
  const session = await getSession();
  const params = await searchParams;
  const category = typeof params.category === "string" ? params.category : undefined;
  const voice = params.voice === "1";

  if (!session) {
    const next = `/start${category ? `?category=${category}` : ""}${voice ? `${category ? "&" : "?"}voice=1` : ""}`;
    return <LoginGate next={next} />;
  }

  return <IntakeWizard initialCategory={category} startWithVoice={voice} />;
}
