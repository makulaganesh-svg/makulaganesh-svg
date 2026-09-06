import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocationContext } from "../context/LocationContext";
import { api } from "../lib/api";

interface Turn {
  question: string;
  answer: string;
}

export function AssistantPage() {
  const { t } = useTranslation();
  const location = useLocationContext();
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [loading, setLoading] = useState(false);

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim() || !location.effective) return;
    setLoading(true);
    try {
      const res = await api.askAssistant(question, location.effective.lat, location.effective.lon);
      setTurns((prev) => [...prev, { question, answer: res.answer }]);
      setQuestion("");
    } catch (err) {
      setTurns((prev) => [...prev, { question, answer: `Error: ${(err as Error).message}` }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">{t("assistant.title")}</h1>
      <p className="text-xs opacity-60">{t("assistant.disclaimer")}</p>

      <div className="flex flex-col gap-3">
        {turns.map((turn, i) => (
          <div key={i} className="flex flex-col gap-1">
            <div className="self-end rounded-2xl px-4 py-2 max-w-[85%]" style={{ background: "var(--accent)", color: "white" }}>
              {turn.question}
            </div>
            <div className="self-start rounded-2xl px-4 py-2 max-w-[85%]" style={{ background: "var(--surface-2)" }}>
              {turn.answer}
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={ask} className="flex gap-2 mt-auto">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={t("assistant.placeholder")}
          disabled={!location.effective}
          className="flex-1 rounded-xl border px-4 py-3"
          style={{ background: "var(--surface)", borderColor: "var(--border)", color: "var(--text)" }}
        />
        <button
          type="submit"
          disabled={loading || !location.effective}
          className="rounded-xl px-5 py-3 font-semibold text-white disabled:opacity-50"
          style={{ background: "var(--accent)" }}
        >
          {t("assistant.ask")}
        </button>
      </form>
      {!location.effective && (
        <p className="text-xs opacity-60">
          {location.status === "requesting" || location.status === "idle"
            ? t("common.loading")
            : t("onboarding.unavailableBody")}
        </p>
      )}
    </div>
  );
}
