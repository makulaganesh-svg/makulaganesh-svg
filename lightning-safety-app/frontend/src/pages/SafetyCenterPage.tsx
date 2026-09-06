import { useTranslation } from "react-i18next";

const CARD_KEYS = [
  { key: "lightning", icon: "⚡" },
  { key: "thunderstorm", icon: "⛈️" },
  { key: "indoors", icon: "🏠" },
  { key: "outdoors", icon: "🌳" },
  { key: "vehicle", icon: "🚗" },
  { key: "farm", icon: "🚜" },
  { key: "water", icon: "🌊" },
  { key: "travel", icon: "🧳" },
  { key: "children", icon: "🧒" },
  { key: "elderly", icon: "🧓" },
] as const;

export function SafetyCenterPage() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">{t("safetyCenter.title")}</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {CARD_KEYS.map(({ key, icon }) => (
          <div
            key={key}
            className="rounded-2xl border p-4 flex gap-3"
            style={{ background: "var(--surface)", borderColor: "var(--border)" }}
          >
            <span className="text-2xl">{icon}</span>
            <div>
              <div className="font-semibold">{t(`safetyCenter.${key}.title`)}</div>
              <div className="text-sm opacity-80">{t(`safetyCenter.${key}.body`)}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
