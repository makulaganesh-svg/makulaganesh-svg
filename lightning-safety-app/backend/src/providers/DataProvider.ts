import { GeoPoint, ProviderFetchResult } from "../types/domain";

/**
 * A DataProvider fetches weather/lightning warning data for a region around
 * a point. Every provider must return normalized data with clear provenance
 * (source, timestamps) - never raw, unlabeled, or fabricated data.
 */
export interface DataProvider {
  readonly name: string;
  readonly isDemoData: boolean;
  fetchWarningsNear(point: GeoPoint): Promise<ProviderFetchResult>;
}

export class ProviderError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = "ProviderError";
  }
}
