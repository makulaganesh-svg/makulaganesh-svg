import { useTranslation } from "react-i18next";
import { useLocationContext } from "../context/LocationContext";
import { useRisk } from "../hooks/useRisk";
import { RiskBadge } from "../components/RiskBadge";

export function FarmerPage() {
  const { t } = useTranslation();
  const location = useLocationContext();
  const { assessment } = useRisk(
    location.effective?.lat ?? null,
    location.effective?.lon ?? null,
    location.effective?.accuracy ?? null,
  );

  if (!location.effective || !assessment) {
    return <p className="text-sm opacity-70">{t("onboarding.unavailableBody")}</p>;
  }

  const type = assessment.nearestWarning?.type;
  const has = (t: string) => type === t;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold">{t("farmer.title")}</h1>

      <div className="flex justify-center">
        <RiskBadge level={assessment.riskLevel} size="large" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <BigTile icon="⚡" label={t("farmer.lightningRisk")} active={has("LIGHTNING")} />
        <BigTile icon="🌧️" label={t("farmer.rain")} active={has("HEAVY_RAIN")} />
        <BigTile icon="⛈️" label={t("farmer.thunderstorm")} active={has("THUNDERSTORM")} />
        <BigTile icon="💨" label={t("farmer.wind")} active={has("SQUALL")} />
      </div>

      {assessment.validUntil && (
        <div className="text-center rounded-xl border p-4" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <div className="text-xs uppercase opacity-60">{t("farmer.validUntil")}</div>
          <div className="text-lg font-bold">{new Date(assessment.validUntil).toLocaleString()}</div>
        </div>
      )}

      <p className="text-center text-lg font-medium">{assessment.whatShouldIDo}</p>
    </div>
  );
}

function BigTile({ icon, label, active }: { icon: string; label: string; active: boolean }) {
  return (
    <div
      className="rounded-2xl border p-6 flex flex-col items-center gap-2"
      style={{
        background: active ? "var(--yellow-bg)" : "var(--surface)",
        borderColor: active ? "var(--yellow)" : "var(--border)",
      }}
    >
      <span className="text-5xl">{icon}</span>
      <span className="text-lg font-bold text-center">{label}</span>
    </div>
  );
}
