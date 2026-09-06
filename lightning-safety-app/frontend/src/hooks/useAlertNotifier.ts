import { useEffect, useRef } from "react";
import type { RiskAssessment } from "../lib/api";

function playBeep() {
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 880;
    osc.type = "sine";
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {
    // Web Audio unavailable - silently skip the sound cue
  }
}

interface NotifierSettings {
  alertsEnabled: boolean;
  nonCriticalAlertsEnabled: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
}

/** Client-side alert cue: fires a browser Notification (if permitted), a
 * short tone, and vibration (if supported) when the risk assessment's
 * active warning changes or escalates. This is a UX layer on top of - not a
 * replacement for - the server-side alert log / push notifications, which
 * work even when this tab isn't open. */
export function useAlertNotifier(assessment: RiskAssessment | null, settings: NotifierSettings) {
  const lastWarningIdRef = useRef<string | null>(null);
  const lastLevelRef = useRef<string | null>(null);

  useEffect(() => {
    if (!assessment || assessment.dataUnavailable) return;
    if (!settings.alertsEnabled) return;

    const warningId = assessment.nearestWarning?.id ?? null;
    const isCritical = assessment.riskLevel === "RED";
    const isNew = warningId !== null && warningId !== lastWarningIdRef.current;
    const isEscalation =
      warningId !== null &&
      warningId === lastWarningIdRef.current &&
      assessment.riskLevel !== lastLevelRef.current;

    if ((isNew || isEscalation) && (isCritical || settings.nonCriticalAlertsEnabled)) {
      if (settings.soundEnabled) playBeep();
      if (settings.vibrationEnabled && "vibrate" in navigator) {
        navigator.vibrate(isCritical ? [200, 100, 200, 100, 200] : [150]);
      }
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(assessment.headline, {
          body: assessment.whatShouldIDo,
          tag: warningId ?? undefined,
        });
      }
    }

    lastWarningIdRef.current = warningId;
    lastLevelRef.current = assessment.riskLevel;
  }, [assessment, settings.alertsEnabled, settings.nonCriticalAlertsEnabled, settings.soundEnabled, settings.vibrationEnabled]);
}

export async function requestNotificationPermission() {
  if (!("Notification" in window)) return "unsupported" as const;
  if (Notification.permission === "granted") return "granted" as const;
  if (Notification.permission === "denied") return "denied" as const;
  const result = await Notification.requestPermission();
  return result;
}
