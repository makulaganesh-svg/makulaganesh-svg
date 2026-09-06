import { DataProvider } from "./DataProvider";
import { DemoProvider } from "./DemoProvider";
import { ImdCapProvider } from "./ImdCapProvider";
import { TtlCache } from "../services/cache";
import { GeoPoint, ProviderFetchResult } from "../types/domain";
import { config } from "../config/env";
import { logger } from "../utils/logger";

function buildProvider(): DataProvider {
  if (config.dataProvider === "imd") {
    logger.info("Using IMD data provider");
    return new ImdCapProvider();
  }
  logger.warn("Using DEMO data provider - not connected to any real official feed");
  return new DemoProvider();
}

const provider = buildProvider();
const cache = new TtlCache<ProviderFetchResult>(config.provider.cacheTtlSeconds);

function cacheKey(point: GeoPoint): string {
  // Round to ~1km grid so nearby requests share a cache entry and we don't
  // hammer the upstream API on every pixel of user movement.
  return `${point.lat.toFixed(2)},${point.lon.toFixed(2)}`;
}

export async function getWarningsNear(point: GeoPoint): Promise<ProviderFetchResult> {
  const key = cacheKey(point);
  const cached = cache.get(key);
  if (cached) return cached;

  const result = await provider.fetchWarningsNear(point);
  cache.set(key, result);
  return result;
}

export function getActiveProviderInfo() {
  return { name: provider.name, isDemoData: provider.isDemoData };
}
