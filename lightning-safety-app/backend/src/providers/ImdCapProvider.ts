import { XMLParser } from "fast-xml-parser";
import { DataProvider, ProviderError } from "./DataProvider";
import { GeoPoint, NormalizedWarning, ProviderFetchResult, RiskLevel } from "../types/domain";
import { config } from "../config/env";
import { CircuitBreaker } from "../services/circuitBreaker";
import { logger } from "../utils/logger";

/**
 * Adapter for the IMD (India Meteorological Department) CAP (Common Alerting
 * Protocol) warning feed and/or nowcast API, and - where separately
 * authorized - IITM lightning-location data.
 *
 * This is a REAL integration point, not a mock: it performs HTTP requests,
 * parses CAP XML, and normalizes it. It requires operator-supplied
 * credentials (IMD_API_BASE_URL / IMD_API_KEY / IMD_CAP_FEED_URL in .env)
 * which this repository does not and will not ship. Per IMD's published API
 * guidance this may also require IP whitelisting of the deployed server's
 * egress address and proper attribution in the product UI (see
 * IMD_ATTRIBUTION_TEXT), both of which are handled below/configurably rather
 * than hard-coded.
 *
 * If these are not configured, fetchWarningsNear throws ProviderError and
 * the caller (see routes/risk.ts) surfaces a "data temporarily unavailable"
 * state rather than fabricating a warning.
 */
export class ImdCapProvider implements DataProvider {
  readonly name = "India Meteorological Department (IMD)";
  readonly isDemoData = false;

  private breaker = new CircuitBreaker(
    config.circuitBreaker.failureThreshold,
    config.circuitBreaker.cooldownMs,
  );
  private xml = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });

  async fetchWarningsNear(point: GeoPoint): Promise<ProviderFetchResult> {
    if (!config.imd.capFeedUrl && !config.imd.baseUrl) {
      throw new ProviderError(
        "IMD provider is selected but not configured. Set IMD_API_BASE_URL/IMD_CAP_FEED_URL/IMD_API_KEY.",
      );
    }

    if (!this.breaker.canAttempt()) {
      throw new ProviderError("IMD provider circuit breaker is OPEN (recent repeated failures).");
    }

    try {
      const warnings = await this.fetchWithRetry(point);
      this.breaker.onSuccess();
      return {
        warnings,
        lightningActivity: [], // populated separately if IITM_LIGHTNING_API_* is configured and authorized
        sourceTimestamp: new Date().toISOString(),
        receivedAt: new Date().toISOString(),
        source: this.name,
        attribution: config.imd.attribution,
        isDemoData: false,
      };
    } catch (err) {
      this.breaker.onFailure();
      logger.error("IMD provider fetch failed", { error: (err as Error).message });
      throw new ProviderError("Failed to fetch data from IMD.", err);
    }
  }

  private async fetchWithRetry(point: GeoPoint): Promise<NormalizedWarning[]> {
    let lastError: unknown;
    for (let attempt = 0; attempt <= config.provider.maxRetries; attempt++) {
      try {
        return await this.fetchOnce(point);
      } catch (err) {
        lastError = err;
        if (attempt < config.provider.maxRetries) {
          const backoffMs = 2 ** attempt * 500;
          await new Promise((r) => setTimeout(r, backoffMs));
        }
      }
    }
    throw lastError;
  }

  private async fetchOnce(point: GeoPoint): Promise<NormalizedWarning[]> {
    const url = config.imd.capFeedUrl || `${config.imd.baseUrl}/cap`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), config.provider.timeoutMs);

    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          ...(config.imd.apiKey ? { Authorization: `Bearer ${config.imd.apiKey}` } : {}),
          Accept: "application/xml, application/cap+xml, application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`IMD feed responded with HTTP ${response.status}`);
      }

      const contentType = response.headers.get("content-type") || "";
      const body = await response.text();

      if (contentType.includes("json")) {
        return this.normalizeJsonCap(JSON.parse(body), point);
      }
      return this.normalizeXmlCap(body, point);
    } finally {
      clearTimeout(timeout);
    }
  }

  /** Normalizes a CAP-JSON style response. The exact schema depends on the
   * specific authorized IMD product; adjust field mapping once real API
   * documentation/credentials are available. */
  private normalizeJsonCap(payload: unknown, _point: GeoPoint): NormalizedWarning[] {
    const alerts = Array.isArray((payload as any)?.alerts) ? (payload as any).alerts : [];
    return alerts.map((a: any, idx: number) => this.toNormalizedWarning(a, idx));
  }

  /** Normalizes a CAP-XML feed (the standard OASIS CAP 1.2 format IMD/SACHET
   * publish alerts in). */
  private normalizeXmlCap(xmlText: string, _point: GeoPoint): NormalizedWarning[] {
    const parsed = this.xml.parse(xmlText);
    const feed = parsed?.alerts?.alert ?? parsed?.alert ?? [];
    const alerts = Array.isArray(feed) ? feed : [feed];
    return alerts.filter(Boolean).map((a: any, idx: number) => this.toNormalizedWarning(this.capAlertToPlain(a), idx));
  }

  private capAlertToPlain(capAlert: any) {
    const info = Array.isArray(capAlert?.info) ? capAlert.info[0] : capAlert?.info;
    const area = Array.isArray(info?.area) ? info.area[0] : info?.area;
    const [lat, lon] = this.parseCapPoint(area?.circle || area?.["cap:circle"]);
    return {
      id: capAlert?.identifier,
      headline: info?.headline,
      description: info?.description,
      severity: info?.severity,
      onset: info?.onset,
      expires: info?.expires,
      areaDesc: area?.areaDesc,
      lat,
      lon,
      radiusKm: this.parseCapRadius(area?.circle),
    };
  }

  private parseCapPoint(circle?: string): [number, number] {
    if (!circle) return [0, 0];
    const [pointPart] = circle.split(" ");
    const [lat, lon] = pointPart.split(",").map(Number);
    return [lat || 0, lon || 0];
  }

  private parseCapRadius(circle?: string): number {
    if (!circle) return 25;
    const parts = circle.split(" ");
    const radius = Number(parts[1]);
    return Number.isFinite(radius) ? radius : 25;
  }

  private toNormalizedWarning(a: any, idx: number): NormalizedWarning {
    return {
      id: String(a.id ?? `imd-${idx}-${Date.now()}`),
      type: this.mapWarningType(a.headline || a.description),
      headline: a.headline || "Official weather warning",
      description: a.description || "",
      severity: this.mapCapSeverity(a.severity),
      center: { lat: Number(a.lat) || 0, lon: Number(a.lon) || 0 },
      radiusKm: Number(a.radiusKm) || 25,
      district: a.areaDesc,
      issuedAt: a.onset || new Date().toISOString(),
      validUntil: a.expires || new Date(Date.now() + 3 * 3600_000).toISOString(),
      source: this.name,
      sourceUrl: config.imd.baseUrl || undefined,
    };
  }

  private mapCapSeverity(severity?: string): RiskLevel {
    switch ((severity || "").toLowerCase()) {
      case "extreme":
        return "RED";
      case "severe":
        return "ORANGE";
      case "moderate":
        return "YELLOW";
      default:
        return "YELLOW";
    }
  }

  private mapWarningType(text?: string): NormalizedWarning["type"] {
    const t = (text || "").toLowerCase();
    if (t.includes("lightning")) return "LIGHTNING";
    if (t.includes("thunderstorm")) return "THUNDERSTORM";
    if (t.includes("hail")) return "HAIL";
    if (t.includes("squall")) return "SQUALL";
    if (t.includes("rain")) return "HEAVY_RAIN";
    return "SEVERE_WEATHER";
  }
}
