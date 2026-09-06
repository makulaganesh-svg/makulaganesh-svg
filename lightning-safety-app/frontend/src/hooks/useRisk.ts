import { useCallback, useEffect, useRef, useState } from "react";
import { api, type RiskAssessment } from "../lib/api";

const POLL_INTERVAL_MS = 2 * 60_000; // matches backend PROVIDER_CACHE_TTL_SECONDS default (~2 min)

interface RiskQueryState {
  assessment: RiskAssessment | null;
  lowAccuracy: boolean;
  loading: boolean;
  error: string | null;
}

/** Fetches + periodically refreshes the risk assessment for a location.
 * Deliberately does NOT poll faster than the backend's own cache TTL, so we
 * never hammer the upstream official API (section 23). */
export function useRisk(lat: number | null, lon: number | null, accuracy: number | null) {
  const [state, setState] = useState<RiskQueryState>({
    assessment: null,
    lowAccuracy: false,
    loading: false,
    error: null,
  });
  const intervalRef = useRef<number | null>(null);

  const fetchNow = useCallback(async () => {
    if (lat === null || lon === null) return;
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await api.getRisk(lat, lon, accuracy ?? undefined);
      setState({ assessment: res.assessment, lowAccuracy: res.lowAccuracy, loading: false, error: null });
    } catch (err) {
      setState((prev) => ({ ...prev, loading: false, error: (err as Error).message }));
    }
  }, [lat, lon, accuracy]);

  useEffect(() => {
    if (lat === null || lon === null) return;
    fetchNow();
    intervalRef.current = window.setInterval(fetchNow, POLL_INTERVAL_MS);
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lon]);

  return { ...state, refresh: fetchNow };
}
