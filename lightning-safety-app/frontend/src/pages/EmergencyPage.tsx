import { useTranslation } from "react-i18next";

export function EmergencyPage() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold" style={{ color: "var(--red)" }}>
        🆘 {t("emergency.title")}
      </h1>
      <p className="text-sm rounded-xl border p-4" style={{ background: "var(--red-bg)", color: "var(--red)", borderColor: "var(--red)" }}>
        {t("emergency.disclaimer")}
      </p>
      <a
        href="tel:112"
        className="rounded-xl border p-4 flex items-center justify-between no-underline"
        style={{ background: "var(--surface)", borderColor: "var(--border)", color: "var(--text)" }}
      >
        <span className="font-semibold">{t("emergency.callHelpline")}</span>
        <span>📞</span>
      </a>
      <a
        href="tel:1078"
        className="rounded-xl border p-4 flex items-center justify-between no-underline"
        style={{ background: "var(--surface)", borderColor: "var(--border)", color: "var(--text)" }}
      >
        <span className="font-semibold">{t("emergency.disasterHelpline")}</span>
        <span>📞</span>
      </a>
    </div>
  );
}
