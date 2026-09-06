import { useTranslation } from "react-i18next";
import { useAlertPrefs } from "../hooks/useAlertPrefs";
import { useAuth } from "../context/AuthContext";
import { SUPPORTED_LANGUAGES } from "../i18n";
import { api, setToken } from "../lib/api";
import { requestNotificationPermission } from "../hooks/useAlertNotifier";

export function SettingsPage() {
  const { t, i18n } = useTranslation();
  const { prefs, update } = useAlertPrefs();
  const { user, logout } = useAuth();

  function setLanguage(code: string) {
    update({ language: code });
    i18n.changeLanguage(code);
  }

  async function deleteLocation() {
    if (!user) return;
    if (!confirm(t("settings.deleteLocation") + "?")) return;
    await api.deleteMyLocation();
  }

  async function deleteAccount() {
    if (!user) return;
    if (!confirm(t("settings.deleteAccount") + "?")) return;
    await api.deleteAccount();
    setToken(null);
    logout();
  }

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-xl font-bold">{t("settings.title")}</h1>

      <Section title={t("settings.language")}>
        <select
          value={prefs.language}
          onChange={(e) => setLanguage(e.target.value)}
          className="rounded-lg border px-3 py-2"
          style={{ background: "var(--surface)", borderColor: "var(--border)", color: "var(--text)" }}
        >
          {SUPPORTED_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>
        <p className="text-xs opacity-50 mt-1">
          Best-effort community translations. Please verify safety-critical wording before relying on it in a
          real emergency.
        </p>
      </Section>

      <Section title={t("settings.units")}>
        <ToggleGroup
          value={prefs.units}
          options={[
            { value: "metric", label: "km / °C" },
            { value: "imperial", label: "mi / °F" },
          ]}
          onChange={(v) => update({ units: v as "metric" | "imperial" })}
        />
      </Section>

      <Section title={t("settings.alertsEnabled")}>
        <Toggle checked={prefs.alertsEnabled} onChange={(v) => update({ alertsEnabled: v })} />
      </Section>

      <Section title={t("settings.nonCritical")}>
        <Toggle checked={prefs.nonCriticalAlertsEnabled} onChange={(v) => update({ nonCriticalAlertsEnabled: v })} />
        <p className="text-xs opacity-50 mt-1">{t("settings.criticalNotice")}</p>
      </Section>

      <Section title={t("settings.distancePreference")}>
        <ToggleGroup
          value={prefs.alertDistancePreference}
          options={[
            { value: "nearby", label: t("settings.nearby") },
            { value: "moderate", label: t("settings.moderate") },
            { value: "far", label: t("settings.far") },
          ]}
          onChange={(v) => update({ alertDistancePreference: v as "nearby" | "moderate" | "far" })}
        />
      </Section>

      <Section title={t("settings.sound")}>
        <Toggle checked={prefs.soundEnabled} onChange={(v) => update({ soundEnabled: v })} />
      </Section>

      <Section title={t("settings.vibration")}>
        <Toggle checked={prefs.vibrationEnabled} onChange={(v) => update({ vibrationEnabled: v })} />
      </Section>

      <button
        onClick={() => requestNotificationPermission()}
        className="self-start rounded-lg border px-4 py-2 text-sm"
        style={{ borderColor: "var(--border)" }}
      >
        Enable browser push notifications
      </button>

      {user && (
        <div className="mt-4 flex flex-col gap-2 border-t pt-4" style={{ borderColor: "var(--border)" }}>
          <button onClick={deleteLocation} className="self-start text-sm underline" style={{ color: "var(--orange)" }}>
            {t("settings.deleteLocation")}
          </button>
          <button onClick={deleteAccount} className="self-start text-sm underline" style={{ color: "var(--red)" }}>
            {t("settings.deleteAccount")}
          </button>
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border p-4" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
      <div className="text-sm font-semibold mb-2">{title}</div>
      {children}
    </div>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-12 h-7 rounded-full relative transition-colors"
      style={{ background: checked ? "var(--accent)" : "var(--border)" }}
    >
      <span
        className="absolute top-0.5 h-6 w-6 rounded-full bg-white transition-transform"
        style={{ transform: checked ? "translateX(22px)" : "translateX(2px)" }}
      />
    </button>
  );
}

function ToggleGroup({
  value,
  options,
  onChange,
}: {
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex gap-2 flex-wrap">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className="rounded-lg px-3 py-1.5 text-sm border"
          style={{
            borderColor: "var(--border)",
            background: value === o.value ? "var(--accent)" : "var(--surface-2)",
            color: value === o.value ? "white" : "var(--text)",
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
