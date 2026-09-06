import { RiskAssessment, RiskLevel } from "../types/domain";

export type AlertDistancePreference = "nearby" | "moderate" | "far";

export interface AlertUserSettings {
  alertsEnabled: boolean;
  nonCriticalAlertsEnabled: boolean;
  alertDistancePreference: AlertDistancePreference;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
}

export interface AlertEvent {
  id: string;
  kind: "NEW_WARNING" | "ESCALATION" | "EXPIRATION" | "DATA_UNAVAILABLE";
  severity: RiskLevel;
  isCritical: boolean;
  title: string;
  body: string;
  source: string;
  issuedAt: string | null;
  validUntil: string | null;
  isTest: boolean;
  createdAt: string;
}

const SEVERITY_RANK: Record<RiskLevel, number> = { GREEN: 0, YELLOW: 1, ORANGE: 2, RED: 3 };

/** Minimal persisted snapshot of a user's last risk assessment, used only for
 * dedupe/escalation comparisons - not the full assessment object. */
export interface PreviousRiskSnapshot {
  riskLevel: RiskLevel;
  dataUnavailable: boolean;
  source: string;
  nearestWarningId: string | null;
}

const DEFAULT_SETTINGS: AlertUserSettings = {
  alertsEnabled: true,
  nonCriticalAlertsEnabled: true,
  alertDistancePreference: "moderate",
  soundEnabled: true,
  vibrationEnabled: true,
};

/**
 * Decides what (if any) alert should fire given the previous and current
 * risk assessment for a user. Pure/stateless: callers persist AlertEvents
 * and use them for dedupe on the next call by passing the last-known
 * assessment back in.
 *
 * Critical (RED) warnings always fire regardless of the user's non-critical
 * alert preference - user settings can only mute YELLOW/ORANGE-level
 * notifications, never a RED official warning.
 */
export function evaluateAlerts(
  previous: PreviousRiskSnapshot | null,
  current: RiskAssessment,
  settingsInput?: Partial<AlertUserSettings>,
): AlertEvent[] {
  const settings = { ...DEFAULT_SETTINGS, ...settingsInput };
  const events: AlertEvent[] = [];
  const now = new Date().toISOString();

  if (!settings.alertsEnabled) return events;

  if (current.dataUnavailable) {
    if (previous && !previous.dataUnavailable && settings.nonCriticalAlertsEnabled) {
      events.push({
        id: `unavailable-${Date.now()}`,
        kind: "DATA_UNAVAILABLE",
        severity: "GREEN",
        isCritical: false,
        title: "Live weather data unavailable",
        body: "We temporarily lost connection to the official data source. Showing this notice instead of possibly outdated risk information.",
        source: current.source,
        issuedAt: null,
        validUntil: null,
        isTest: false,
        createdAt: now,
      });
    }
    return events;
  }

  const prevWarningId = previous?.nearestWarningId ?? null;
  const currWarningId = current.nearestWarning?.id ?? null;
  const isCritical = current.riskLevel === "RED";

  // Warning cleared / expired
  if (prevWarningId && !currWarningId) {
    if (isCritical || settings.nonCriticalAlertsEnabled) {
      events.push({
        id: `expired-${prevWarningId}`,
        kind: "EXPIRATION",
        severity: "GREEN",
        isCritical: false,
        title: "Warning cleared",
        body: "The previous lightning/thunderstorm warning near your location has expired or is no longer active.",
        source: previous!.source,

        issuedAt: null,
        validUntil: null,
        isTest: false,
        createdAt: now,
      });
    }
    return events;
  }

  if (!currWarningId) return events;

  const shouldAlertForDistance = passesDistancePreference(current, settings.alertDistancePreference);
  if (!isCritical && !shouldAlertForDistance) return events;
  if (!isCritical && !settings.nonCriticalAlertsEnabled) return events;

  const isNew = currWarningId !== prevWarningId;
  const isEscalation =
    !isNew &&
    previous &&
    SEVERITY_RANK[current.riskLevel] > SEVERITY_RANK[previous.riskLevel];

  if (isNew) {
    events.push(toAlertEvent(current, "NEW_WARNING", now));
  } else if (isEscalation) {
    events.push(toAlertEvent(current, "ESCALATION", now));
  }

  return events;
}

function passesDistancePreference(current: RiskAssessment, pref: AlertDistancePreference): boolean {
  if (current.distanceKm === null) return true;
  if (pref === "nearby") return current.distanceKm <= 25;
  if (pref === "moderate") return current.distanceKm <= 50;
  return true; // "far"
}

function toAlertEvent(
  current: RiskAssessment,
  kind: AlertEvent["kind"],
  now: string,
): AlertEvent {
  return {
    id: `${kind}-${current.nearestWarning!.id}-${now}`,
    kind,
    severity: current.riskLevel,
    isCritical: current.riskLevel === "RED",
    title:
      kind === "ESCALATION"
        ? `Warning upgraded: ${current.headline}`
        : `Lightning/Thunderstorm alert: ${current.headline}`,
    body: current.whatShouldIDo,
    source: current.source,
    issuedAt: current.issuedAt,
    validUntil: current.validUntil,
    isTest: false,
    createdAt: now,
  };
}
