import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useLocationContext } from "../context/LocationContext";
import { useRisk } from "../hooks/useRisk";
import { useAlertPrefs } from "../hooks/useAlertPrefs";
import { useAlertNotifier, requestNotificationPermission } from "../hooks/useAlertNotifier";
import { RiskBadge } from "../components/RiskBadge";

export function HomePage() {
  const { t, i18n } = useTranslation();
  const location = useLocationContext();
  const { prefs } = useAlertPrefs();
  const { assessment, lowAccuracy, loading, error, refresh } = useRisk(
    location.effective?.lat ?? null,
    location.effective?.lon ?? null,
    location.effective?.accuracy ?? null,
  );

  useAlertNotifier(assessment, prefs);

  useEffect(() => {
    if (prefs.language !== i18n.language) i18n.changeLanguage(prefs.language);
  }, [prefs.language, i18n]);

  useEffect(() => {
    if (assessment?.riskLevel === "RED" || assessment?.riskLevel === "ORANGE") {
      requestNotificationPermission();
    }
  }, [assessment?.riskLevel]);

  if (!location.effective) {
    return <OnboardingCard />;
  }

  return (
    <div className="flex flex-col gap-4">
      {location.status === "denied" && (
        <Banner tone="warning">{t("onboarding.deniedBody")}</Banner>
      )}
      {location.status === "low-accuracy" && !location.effective.isManual && (
        <Banner tone="warning">{t("onboarding.lowAccuracyBody")}</Banner>
      )}
      {location.status === "stale" && !location.effective.isManual && (
        <Banner tone="warning">{t("onboarding.staleBody")}</Banner>
      )}
      {lowAccuracy && (
        <Banner tone="warning">{t("onboarding.lowAccuracyBody")}</Banner>
      )}

      {loading && !assessment && <div className="text-sm opacity-70">{t("common.loading")}</div>}
      {error && <Banner tone="danger">{error}</Banner>}

      {assessment && (
        <>
          {assessment.dataUnavailable && <Banner tone="danger">{t("common.dataUnavailable")}</Banner>}
          {assessment.isDemoData && <Banner tone="info">{t("common.demoDataNotice")}</Banner>}
          {assessment.isStale && !assessment.dataUnavailable && (
            <Banner tone="warning">{t("common.staleNotice")}</Banner>
          )}

          <section
            className="rounded-3xl border p-6 flex flex-col items-center gap-4 text-center"
            style={{ background: "var(--surface)", borderColor: "var(--border)" }}
          >
            <div className="text-xs font-semibold tracking-widest opacity-60">{t("home.currentRisk")}</div>
            <RiskBadge level={assessment.riskLevel} size="large" />
            <p className="text-base max-w-md">
              {assessment.dataUnavailable ? assessment.headline : assessment.nearestWarning ? assessment.headline : t("home.noWarning")}
            </p>

            <div className="grid grid-cols-2 gap-3 w-full max-w-sm text-sm mt-2">
              {assessment.distanceKm !== null && (
                <Stat label={t("home.distance")} value={`${assessment.distanceKm} km ${assessment.bearingCompass ?? ""}`} />
              )}
              {assessment.nearestWarning && (
                <Stat label={t("home.warningType")} value={assessment.nearestWarning.type.replace("_", " ")} />
              )}
              <Stat label={t("common.source")} value={assessment.source} />
              <Stat label={t("common.lastUpdated")} value={formatTime(assessment.receivedAt)} />
              {assessment.issuedAt && <Stat label={t("common.issued")} value={formatTime(assessment.issuedAt)} />}
              {assessment.validUntil && <Stat label={t("common.validUntil")} value={formatTime(assessment.validUntil)} />}
            </div>
          </section>

          <div className="rounded-2xl border p-4" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
            <div className="text-xs font-semibold opacity-60 mb-1">{t("home.whatIsHappening")}</div>
            <p className="text-sm mb-3">{assessment.whatIsHappening}</p>
            <div className="text-xs font-semibold opacity-60 mb-1">{t("home.whatShouldIDo")}</div>
            <p className="text-sm">{assessment.whatShouldIDo}</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <NavButton to="/map" label={t("home.viewMap")} />
            <NavButton to="/safety" label={t("home.safety")} />
            <NavButton to="/settings" label={t("home.alertSettings")} />
            <NavButton to="/search" label={t("home.changeLocation")} onClick={location.clearManualLocation} />
          </div>

          <button
            onClick={refresh}
            className="self-start text-xs underline opacity-70"
          >
            {t("common.retry")}
          </button>
        </>
      )}
    </div>
  );
}

function OnboardingCard() {
  const { t } = useTranslation();
  const location = useLocationContext();

  return (
    <div
      className="rounded-3xl border p-8 flex flex-col items-center gap-4 text-center max-w-md mx-auto mt-8"
      style={{ background: "var(--surface)", borderColor: "var(--border)" }}
    >
      <span className="text-5xl">📍</span>
      <h1 className="text-xl font-bold">{t("onboarding.title")}</h1>
      <p className="text-sm opacity-80">{t("onboarding.body")}</p>
      <button
        onClick={location.requestOnce}
        className="rounded-xl px-6 py-3 font-semibold text-white"
        style={{ background: "var(--accent)" }}
      >
        {t("onboarding.allow")}
      </button>

      {location.status === "requesting" && <div className="text-sm opacity-70">{t("common.loading")}</div>}
      {location.status === "denied" && (
        <div className="text-sm" style={{ color: "var(--red)" }}>
          {t("onboarding.deniedTitle")} - {t("onboarding.deniedBody")}
        </div>
      )}
      {location.status === "unavailable" && (
        <div className="text-sm" style={{ color: "var(--red)" }}>
          {t("onboarding.unavailableTitle")} - {t("onboarding.unavailableBody")}
        </div>
      )}
      <Link to="/search" className="text-sm underline">
        {t("nav.villageSearch")}
      </Link>
    </div>
  );
}

function Banner({ tone, children }: { tone: "info" | "warning" | "danger"; children: React.ReactNode }) {
  const colors = {
    info: { bg: "var(--surface-2)", fg: "var(--text)" },
    warning: { bg: "var(--yellow-bg)", fg: "var(--yellow)" },
    danger: { bg: "var(--red-bg)", fg: "var(--red)" },
  }[tone];
  return (
    <div className="rounded-xl px-4 py-3 text-sm font-medium border" style={{ background: colors.bg, color: colors.fg, borderColor: colors.fg }}>
      {children}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg px-3 py-2" style={{ background: "var(--surface-2)" }}>
      <div className="text-[10px] uppercase tracking-wide opacity-60">{label}</div>
      <div className="font-semibold text-sm">{value}</div>
    </div>
  );
}

function NavButton({ to, label, onClick }: { to: string; label: string; onClick?: () => void }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="rounded-xl border px-3 py-3 text-sm font-semibold text-center no-underline"
      style={{ borderColor: "var(--border)", background: "var(--surface)", color: "var(--text)" }}
    >
      {label}
    </Link>
  );
}

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}
