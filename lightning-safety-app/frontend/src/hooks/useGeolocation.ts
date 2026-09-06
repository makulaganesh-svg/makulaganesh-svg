import { useCallback, useEffect, useRef, useState } from "react";

export type LocationStatus =
  | "idle"
  | "requesting"
  | "granted"
  | "denied"
  | "unavailable"
  | "low-accuracy"
  | "stale";

export interface LocationState {
  status: LocationStatus;
  lat: number | null;
  lon: number | null;
  accuracy: number | null;
  timestamp: number | null;
  error: string | null;
}

const STALE_AFTER_MS = 5 * 60_000;
const LOW_ACCURACY_M = 1000;

/** Wraps the browser Geolocation API with the explicit permission states and
 * failure modes called for in section 4: granted / denied / unavailable /
 * low-accuracy / stale. Never watches silently without the caller starting
 * it, and callers can stop watching at any time. */
export function useGeolocation() {
  const [state, setState] = useState<LocationState>({
    status: "idle",
    lat: null,
    lon: null,
    accuracy: null,
    timestamp: null,
    error: null,
  });
  const watchIdRef = useRef<number | null>(null);

  const applyPosition = useCallback((pos: GeolocationPosition) => {
    const accuracy = pos.coords.accuracy;
    setState({
      status: accuracy > LOW_ACCURACY_M ? "low-accuracy" : "granted",
      lat: pos.coords.latitude,
      lon: pos.coords.longitude,
      accuracy,
      timestamp: pos.timestamp,
      error: null,
    });
  }, []);

  const applyError = useCallback((err: GeolocationPositionError) => {
    setState((prev) => ({
      ...prev,
      status: err.code === err.PERMISSION_DENIED ? "denied" : "unavailable",
      error: err.message,
    }));
  }, []);

  const requestOnce = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setState((prev) => ({ ...prev, status: "unavailable", error: "Geolocation is not supported on this device/browser." }));
      return;
    }
    setState((prev) => ({ ...prev, status: "requesting" }));
    navigator.geolocation.getCurrentPosition(applyPosition, applyError, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 60000,
    });
  }, [applyPosition, applyError]);

  const startWatching = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setState((prev) => ({ ...prev, status: "unavailable", error: "Geolocation is not supported on this device/browser." }));
      return;
    }
    if (watchIdRef.current !== null) return;
    watchIdRef.current = navigator.geolocation.watchPosition(applyPosition, applyError, {
      enableHighAccuracy: true,
      maximumAge: 60000,
    });
  }, [applyPosition, applyError]);

  const stopWatching = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  // Detect stale fixes (permission granted, but no update for a while and
  // watch has stopped, e.g. backgrounded tab) - never silently show an old
  // fix as if it were current without at least flagging it.
  useEffect(() => {
    if (state.timestamp === null) return;
    const interval = setInterval(() => {
      setState((prev) => {
        if (prev.timestamp === null) return prev;
        const age = Date.now() - prev.timestamp;
        if (age > STALE_AFTER_MS && prev.status !== "stale" && prev.status !== "denied" && prev.status !== "unavailable") {
          return { ...prev, status: "stale" };
        }
        return prev;
      });
    }, 30_000);
    return () => clearInterval(interval);
  }, [state.timestamp]);

  useEffect(() => stopWatching, [stopWatching]);

  return { ...state, requestOnce, startWatching, stopWatching };
}
