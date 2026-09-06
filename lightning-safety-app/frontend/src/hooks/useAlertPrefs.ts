import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

export interface AlertPrefs {
  language: string;
  units: "metric" | "imperial";
  alertsEnabled: boolean;
  nonCriticalAlertsEnabled: boolean;
  alertDistancePreference: "nearby" | "moderate" | "far";
  soundEnabled: boolean;
  vibrationEnabled: boolean;
}

const DEFAULT_PREFS: AlertPrefs = {
  language: "en",
  units: "metric",
  alertsEnabled: true,
  nonCriticalAlertsEnabled: true,
  alertDistancePreference: "moderate",
  soundEnabled: true,
  vibrationEnabled: true,
};

const STORAGE_KEY = "meghdoot.prefs";

function loadLocal(): AlertPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    // localStorage unavailable - fall back to defaults for this session
  }
  return DEFAULT_PREFS;
}

/** Alert preferences persist in localStorage always (works for anonymous
 * use), and additionally sync to the backend when the user is signed in so
 * settings follow them across devices. */
export function useAlertPrefs() {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState<AlertPrefs>(loadLocal);

  useEffect(() => {
    if (!user) return;
    api
      .getSettings()
      .then((r) => setPrefs((prev) => ({ ...prev, ...(r.settings as Partial<AlertPrefs>) })))
      .catch(() => void 0);
  }, [user]);

  const update = useCallback(
    (patch: Partial<AlertPrefs>) => {
      setPrefs((prev) => {
        const next = { ...prev, ...patch };
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // best-effort only
        }
        return next;
      });
      if (user) {
        api.updateSettings(patch).catch(() => void 0);
      }
    },
    [user],
  );

  return { prefs, update };
}
