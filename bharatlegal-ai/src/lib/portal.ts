export const OFFICIAL_PORTAL_URL = "https://cybercrime.gov.in/";
export const CYBER_FRAUD_HELPLINE = "1930";

/**
 * There is no authorized, technically-supported submission API for the
 * National Cyber Crime Reporting Portal available to this application.
 * This function exists so the integration point is explicit in code:
 * if BharatLegal AI is ever granted a real, authorized integration, it
 * plugs in here and the UI automatically switches from the guided
 * "file it yourself" workflow to real automated submission. Until then
 * it must always return unavailable — never fabricate availability.
 */
export function officialSubmissionAvailable(): boolean {
  return false;
}
