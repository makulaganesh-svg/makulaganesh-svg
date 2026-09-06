import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useGeolocation, type LocationStatus } from "../hooks/useGeolocation";

interface EffectiveLocation {
  lat: number;
  lon: number;
  accuracy: number | null;
  label: string | null; // set when the user manually picked a place
  isManual: boolean;
}

interface LocationContextValue {
  status: LocationStatus;
  error: string | null;
  effective: EffectiveLocation | null;
  requestOnce: () => void;
  startWatching: () => void;
  stopWatching: () => void;
  setManualLocation: (lat: number, lon: number, label: string) => void;
  clearManualLocation: () => void;
}

const LocationContext = createContext<LocationContextValue | null>(null);

export function LocationProvider({ children }: { children: ReactNode }) {
  const geo = useGeolocation();
  const [manual, setManual] = useState<{ lat: number; lon: number; label: string } | null>(null);

  // Request location once on app load regardless of which page/route the user
  // lands on first (deep link, PWA relaunch, etc.) - not just from HomePage.
  useEffect(() => {
    if (geo.status === "idle") geo.requestOnce();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const effective = useMemo<EffectiveLocation | null>(() => {
    if (manual) return { lat: manual.lat, lon: manual.lon, accuracy: null, label: manual.label, isManual: true };
    if (geo.lat !== null && geo.lon !== null) {
      return { lat: geo.lat, lon: geo.lon, accuracy: geo.accuracy, label: null, isManual: false };
    }
    return null;
  }, [manual, geo.lat, geo.lon, geo.accuracy]);

  const value: LocationContextValue = {
    status: geo.status,
    error: geo.error,
    effective,
    requestOnce: geo.requestOnce,
    startWatching: geo.startWatching,
    stopWatching: geo.stopWatching,
    setManualLocation: (lat, lon, label) => setManual({ lat, lon, label }),
    clearManualLocation: () => setManual(null),
  };

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocationContext() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error("useLocationContext must be used within LocationProvider");
  return ctx;
}
