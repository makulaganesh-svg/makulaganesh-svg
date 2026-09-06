export type RiskLevel = "GREEN" | "YELLOW" | "ORANGE" | "RED";

export interface NormalizedWarning {
  id: string;
  type: string;
  headline: string;
  description: string;
  severity: RiskLevel;
  center: { lat: number; lon: number };
  radiusKm: number;
  district?: string;
  state?: string;
  issuedAt: string;
  validUntil: string;
  source: string;
  sourceUrl?: string;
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

const TOKEN_KEY = "meghdoot.token";

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // localStorage unavailable (private mode etc) - auth simply won't persist
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`/api${path}`, { ...options, headers });
  if (!res.ok) {
    let body: any = null;
    try {
      body = await res.json();
    } catch {
      // no JSON body
    }
    throw new ApiError(body?.error || `Request failed (${res.status})`, res.status, body);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export class ApiError extends Error {
  status: number;
  body?: unknown;
  constructor(message: string, status: number, body?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

export const api = {
  health: () => request<{ status: string; provider: { name: string; isDemoData: boolean }; lastSuccessfulFetch: string | null }>("/health"),

  getRisk: (lat: number, lon: number, accuracy?: number) =>
    request<{ assessment: RiskAssessment; lowAccuracy: boolean; providerInfo: { name: string; isDemoData: boolean } }>(
      `/risk?lat=${lat}&lon=${lon}${accuracy ? `&accuracy=${accuracy}` : ""}`,
    ),

  getWarningsForMap: (lat: number, lon: number) =>
    request<{
      warnings: NormalizedWarning[];
      lightningActivity: Array<{ lat: number; lon: number; timestamp: string; source: string }>;
      source: string;
      attribution: string;
      sourceTimestamp: string | null;
      receivedAt: string;
      isDemoData: boolean;
    }>(`/warnings?lat=${lat}&lon=${lon}`),

  register: (email: string, password: string) =>
    request<{ token: string; user: { id: string; email: string; role: string } }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  login: (email: string, password: string) =>
    request<{ token: string; user: { id: string; email: string; role: string } }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  me: () => request<{ user: { id: string; email: string; role: string } }>("/auth/me"),

  deleteAccount: () => request<void>("/auth/me", { method: "DELETE" }),
  deleteMyLocation: () => request<void>("/auth/me/location", { method: "DELETE" }),

  getSettings: () => request<{ settings: Record<string, unknown> }>("/settings"),
  updateSettings: (patch: Record<string, unknown>) =>
    request<{ settings: Record<string, unknown> }>("/settings", { method: "PATCH", body: JSON.stringify(patch) }),

  getAlerts: () => request<{ alerts: unknown[] }>("/alerts"),
  sendTestAlert: (severity: RiskLevel) =>
    request<{ alert: unknown }>("/alerts/test", { method: "POST", body: JSON.stringify({ severity }) }),

  searchPlaces: (q: string) =>
    request<{ results: Array<{ state: string; district: string; city: string; lat: number; lon: number }> }>(
      `/places/search?q=${encodeURIComponent(q)}`,
    ),

  getFamily: () => request<{ members: unknown[] }>("/family"),
  addFamilyMember: (displayName: string, inviteEmail?: string) =>
    request<{ id: string }>("/family", { method: "POST", body: JSON.stringify({ displayName, inviteEmail }) }),
  removeFamilyMember: (id: string) => request<void>(`/family/${id}`, { method: "DELETE" }),

  adminOverview: () => request<Record<string, unknown>>("/admin/overview"),
  adminAlerts: () => request<{ alerts: unknown[] }>("/admin/alerts"),
  adminAuditLog: () => request<{ entries: unknown[] }>("/admin/audit-log"),

  askAssistant: (question: string, lat: number, lon: number) =>
    request<{ answer: string; assessment: Record<string, unknown> }>("/assistant/ask", {
      method: "POST",
      body: JSON.stringify({ question, lat, lon }),
    }),

  vapidPublicKey: () => request<{ publicKey: string | null; configured: boolean }>("/push/vapid-public-key"),
  pushSubscribe: (sub: PushSubscriptionJSON) =>
    request<{ ok: boolean }>("/push/subscribe", { method: "POST", body: JSON.stringify(sub) }),
};
