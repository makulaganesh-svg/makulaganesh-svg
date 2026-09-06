export type RiskLevel = "GREEN" | "YELLOW" | "ORANGE" | "RED";

export type WarningType =
  | "LIGHTNING"
  | "THUNDERSTORM"
  | "HEAVY_RAIN"
  | "SQUALL"
  | "HAIL"
  | "SEVERE_WEATHER";

export interface GeoPoint {
  lat: number;
  lon: number;
}

/** A single official (or demo) warning polygon/point, normalized to a common shape
 * regardless of which upstream provider produced it. */
export interface NormalizedWarning {
  id: string;
  type: WarningType;
  headline: string;
  description: string;
  severity: RiskLevel;
  /** Center point used for distance calculation. Real CAP polygons may be
   * irregular; this is a simplification documented in the README. */
  center: GeoPoint;
  /** Approximate radius in km this warning is considered to apply to, when
   * the source does not provide a precise polygon. */
  radiusKm: number;
  district?: string;
  state?: string;
  issuedAt: string; // ISO 8601, from the source
  validUntil: string; // ISO 8601, from the source
  source: string; // e.g. "India Meteorological Department (IMD)"
  sourceUrl?: string;
}

/** A single lightning strike/activity point, where authorized data is available. */
export interface LightningActivityPoint {
  lat: number;
  lon: number;
  timestamp: string; // ISO 8601
  source: string;
}

export interface ProviderFetchResult {
  warnings: NormalizedWarning[];
  lightningActivity: LightningActivityPoint[];
  /** When this data was produced/observed by the upstream source, if known. */
  sourceTimestamp: string | null;
  /** When our server actually received/fetched this data. */
  receivedAt: string;
  source: string;
  attribution: string;
  isDemoData: boolean;
}

export interface RiskAssessment {
  riskLevel: RiskLevel;
  headline: string;
  whatIsHappening: string;
  whatShouldIDo: string;
  distanceKm: number | null;
  bearingDeg: number | null;
  bearingCompass: string | null;
  nearestWarning: NormalizedWarning | null;
  allRelevantWarnings: NormalizedWarning[];
  source: string;
  attribution: string;
  issuedAt: string | null;
  validUntil: string | null;
  receivedAt: string;
  sourceTimestamp: string | null;
  isStale: boolean;
  isDemoData: boolean;
  dataUnavailable: boolean;
}
