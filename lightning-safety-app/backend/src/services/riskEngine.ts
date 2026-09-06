import { config } from "../config/env";
import { GeoPoint, NormalizedWarning, ProviderFetchResult, RiskAssessment, RiskLevel } from "../types/domain";
import { bearingDeg, bearingToCompass, haversineKm } from "./geo";

const SEVERITY_RANK: Record<RiskLevel, number> = { GREEN: 0, YELLOW: 1, ORANGE: 2, RED: 3 };

function downgradeOneStep(level: RiskLevel): RiskLevel {
  if (level === "RED") return "ORANGE";
  if (level === "ORANGE") return "YELLOW";
  return "YELLOW";
}

function minutesSince(iso: string | null): number | null {
  if (!iso) return null;
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return null;
  return (Date.now() - then) / 60000;
}

function isExpired(warning: NormalizedWarning): boolean {
  const validUntil = new Date(warning.validUntil).getTime();
  return Number.isFinite(validUntil) && validUntil < Date.now();
}

/** Core risk calculation. Distance/proximity only ever widens or softens the
 * *messaging* around an official warning - it never overrides the official
 * severity for a point that the warning's own area covers. */
export function computeRiskAssessment(
  userLocation: GeoPoint,
  fetchResult: ProviderFetchResult,
): RiskAssessment {
  const now = new Date().toISOString();
  const activeWarnings = fetchResult.warnings.filter((w) => !isExpired(w));

  type Candidate = { warning: NormalizedWarning; distanceKm: number; effectiveLevel: RiskLevel };
  const candidates: Candidate[] = [];

  for (const warning of activeWarnings) {
    const distanceKm = haversineKm(userLocation, warning.center);
    const insideOfficialArea = distanceKm <= warning.radiusKm;

    let effectiveLevel: RiskLevel | null = null;
    if (insideOfficialArea) {
      effectiveLevel = warning.severity; // trust official severity fully inside its area
    } else if (distanceKm <= warning.radiusKm + config.risk.nearbyKm) {
      effectiveLevel = downgradeOneStep(warning.severity);
    } else if (distanceKm <= warning.radiusKm + config.risk.moderateKm) {
      effectiveLevel = "YELLOW";
    } else if (distanceKm <= warning.radiusKm + config.risk.farKm) {
      effectiveLevel = SEVERITY_RANK[warning.severity] >= SEVERITY_RANK.ORANGE ? "YELLOW" : "GREEN";
    } else {
      effectiveLevel = "GREEN";
    }

    if (effectiveLevel !== "GREEN") {
      candidates.push({ warning, distanceKm, effectiveLevel });
    }
  }

  candidates.sort((a, b) => {
    const rankDiff = SEVERITY_RANK[b.effectiveLevel] - SEVERITY_RANK[a.effectiveLevel];
    if (rankDiff !== 0) return rankDiff;
    return a.distanceKm - b.distanceKm;
  });

  const top = candidates[0];
  const riskLevel: RiskLevel = top ? top.effectiveLevel : "GREEN";

  const distanceKm = top ? Math.round(top.distanceKm * 10) / 10 : null;
  const bearing = top ? bearingDeg(userLocation, top.warning.center) : null;

  const sourceTimestampMinutesAgo = minutesSince(fetchResult.sourceTimestamp ?? fetchResult.receivedAt);
  const isStale =
    sourceTimestampMinutesAgo !== null && sourceTimestampMinutesAgo > config.staleness.staleAfterMinutes;

  return {
    riskLevel,
    headline: buildHeadline(riskLevel, top?.warning ?? null),
    whatIsHappening: buildWhatIsHappening(riskLevel, top?.warning ?? null, fetchResult),
    whatShouldIDo: buildWhatShouldIDo(riskLevel),
    distanceKm,
    bearingDeg: bearing,
    bearingCompass: bearing !== null ? bearingToCompass(bearing) : null,
    nearestWarning: top?.warning ?? null,
    allRelevantWarnings: candidates.map((c) => c.warning),
    source: fetchResult.source,
    attribution: fetchResult.attribution,
    issuedAt: top?.warning.issuedAt ?? null,
    validUntil: top?.warning.validUntil ?? null,
    receivedAt: fetchResult.receivedAt,
    sourceTimestamp: fetchResult.sourceTimestamp,
    isStale,
    isDemoData: fetchResult.isDemoData,
    dataUnavailable: false,
  };
}

export function buildUnavailableAssessment(
  lastKnown: { receivedAt: string; source: string } | null,
): RiskAssessment {
  return {
    riskLevel: "GREEN",
    headline: "Live official weather data is temporarily unavailable",
    whatIsHappening:
      "We could not reach the official data source just now, so we cannot confirm current lightning/thunderstorm risk for your location.",
    whatShouldIDo:
      "Use general caution during unsettled weather: avoid open fields, isolated trees, and exposed high ground. Check an official source (e.g. IMD) directly if you need confirmed information.",
    distanceKm: null,
    bearingDeg: null,
    bearingCompass: null,
    nearestWarning: null,
    allRelevantWarnings: [],
    source: lastKnown?.source ?? "unavailable",
    attribution: "",
    issuedAt: null,
    validUntil: null,
    receivedAt: lastKnown?.receivedAt ?? new Date(0).toISOString(),
    sourceTimestamp: lastKnown?.receivedAt ?? null,
    isStale: true,
    isDemoData: false,
    dataUnavailable: true,
  };
}

function buildHeadline(level: RiskLevel, warning: NormalizedWarning | null): string {
  if (!warning) return "No significant current warning detected near your location.";
  return warning.headline;
}

function buildWhatIsHappening(
  level: RiskLevel,
  warning: NormalizedWarning | null,
  fetchResult: ProviderFetchResult,
): string {
  if (!warning) {
    return "No official lightning, thunderstorm, or severe weather warning currently applies to your location.";
  }
  const prefix = fetchResult.isDemoData ? "[DEMO DATA] " : "";
  return `${prefix}${warning.description || warning.headline}`;
}

function buildWhatShouldIDo(level: RiskLevel): string {
  switch (level) {
    case "RED":
      return "Seek safe, sturdy indoor shelter immediately. Stay away from windows, water, and electrical appliances until the warning expires.";
    case "ORANGE":
      return "Move toward safer shelter now. Avoid open fields, isolated trees, exposed high ground, and water bodies.";
    case "YELLOW":
      return "Stay alert. Keep checking for updates and be ready to move indoors if conditions worsen.";
    default:
      return "No specific action needed right now. Continue to check back for updates during unsettled weather.";
  }
}
