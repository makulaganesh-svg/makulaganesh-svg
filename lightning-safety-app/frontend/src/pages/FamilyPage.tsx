import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

interface FamilyMember {
  id: string;
  display_name: string;
  invite_email: string | null;
  consent_status: "pending" | "accepted" | "declined";
}

export function FamilyPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    if (!user) return;
    api.getFamily().then((r) => setMembers(r.members as FamilyMember[]));
  }, [user]);

  async function addMember(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await api.addFamilyMember(name, email || undefined);
    setName("");
    setEmail("");
    const r = await api.getFamily();
    setMembers(r.members as FamilyMember[]);
  }

  async function remove(id: string) {
    await api.removeFamilyMember(id);
    setMembers((prev) => prev.filter((m) => m.id !== id));
  }

  if (!user) {
    return (
      <div className="text-sm">
        Sign in to use Family Safety. <Link to="/login" className="underline">{t("nav.home")} / Login</Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">{t("family.title")}</h1>
      <p className="text-xs opacity-60">{t("family.consentNotice")}</p>

      <form onSubmit={addMember} className="flex flex-col gap-2 rounded-xl border p-4" style={{ borderColor: "var(--border)" }}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          className="rounded-lg border px-3 py-2"
          style={{ background: "var(--surface)", borderColor: "var(--border)", color: "var(--text)" }}
        />
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email (optional invite)"
          className="rounded-lg border px-3 py-2"
          style={{ background: "var(--surface)", borderColor: "var(--border)", color: "var(--text)" }}
        />
        <button type="submit" className="self-start rounded-lg px-4 py-2 text-white font-semibold" style={{ background: "var(--accent)" }}>
          {t("family.addMember")}
        </button>
      </form>

      <div className="flex flex-col gap-2">
        {members.map((m) => (
          <div
            key={m.id}
            className="rounded-xl border p-3 flex items-center justify-between"
            style={{ background: "var(--surface)", borderColor: "var(--border)" }}
          >
            <div>
              <div className="font-semibold">{m.display_name}</div>
              <div className="text-xs opacity-60">{t(`family.${m.consent_status}`)}</div>
            </div>
            <button onClick={() => remove(m.id)} className="text-xs underline" style={{ color: "var(--red)" }}>
              {t("common.delete")}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
