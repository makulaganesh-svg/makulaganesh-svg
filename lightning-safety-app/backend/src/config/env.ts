import "dotenv/config";

function num(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function str(name: string, fallback = ""): string {
  const raw = process.env[name];
  return raw === undefined ? fallback : raw;
}

export const config = {
  port: num("PORT", 4000),
  nodeEnv: str("NODE_ENV", "development"),
  publicAppUrl: str("PUBLIC_APP_URL", "http://localhost:5173"),
  corsOrigin: str("CORS_ORIGIN", "http://localhost:5173"),

  jwtSecret: str("JWT_SECRET", ""),
  jwtExpiresIn: str("JWT_EXPIRES_IN", "12h"),
  adminBootstrapEmail: str("ADMIN_BOOTSTRAP_EMAIL", ""),
  adminBootstrapPassword: str("ADMIN_BOOTSTRAP_PASSWORD", ""),

  databaseFile: str("DATABASE_FILE", "./data/meghdoot.db"),

  dataProvider: str("DATA_PROVIDER", "demo") as "demo" | "imd",

  imd: {
    baseUrl: str("IMD_API_BASE_URL"),
    apiKey: str("IMD_API_KEY"),
    capFeedUrl: str("IMD_CAP_FEED_URL"),
    attribution: str("IMD_ATTRIBUTION_TEXT", "Data courtesy India Meteorological Department (IMD)"),
  },

  iitm: {
    baseUrl: str("IITM_LIGHTNING_API_BASE_URL"),
    apiKey: str("IITM_LIGHTNING_API_KEY"),
  },

  vapid: {
    publicKey: str("VAPID_PUBLIC_KEY"),
    privateKey: str("VAPID_PRIVATE_KEY"),
    subject: str("VAPID_SUBJECT", "mailto:admin@example.com"),
  },

  risk: {
    nearbyKm: num("RISK_RADIUS_NEARBY_KM", 20),
    moderateKm: num("RISK_RADIUS_MODERATE_KM", 40),
    farKm: num("RISK_RADIUS_FAR_KM", 100),
  },

  staleness: {
    staleAfterMinutes: num("STALE_AFTER_MINUTES", 30),
    criticalStaleAfterMinutes: num("CRITICAL_STALE_AFTER_MINUTES", 15),
  },

  provider: {
    cacheTtlSeconds: num("PROVIDER_CACHE_TTL_SECONDS", 120),
    timeoutMs: num("PROVIDER_TIMEOUT_MS", 8000),
    maxRetries: num("PROVIDER_MAX_RETRIES", 2),
  },

  circuitBreaker: {
    failureThreshold: num("CIRCUIT_BREAKER_FAILURE_THRESHOLD", 5),
    cooldownMs: num("CIRCUIT_BREAKER_COOLDOWN_MS", 60000),
  },

  rateLimit: {
    windowMs: num("RATE_LIMIT_WINDOW_MS", 60000),
    maxRequests: num("RATE_LIMIT_MAX_REQUESTS", 120),
  },
};

export function assertProductionSecrets() {
  if (config.nodeEnv === "production") {
    const problems: string[] = [];
    if (!config.jwtSecret || config.jwtSecret === "change-me-to-a-long-random-value") {
      problems.push("JWT_SECRET must be set to a strong random value in production.");
    }
    if (config.dataProvider === "imd" && (!config.imd.baseUrl || !config.imd.apiKey)) {
      problems.push("DATA_PROVIDER=imd requires IMD_API_BASE_URL and IMD_API_KEY.");
    }
    if (problems.length) {
      // eslint-disable-next-line no-console
      console.error("[STARTUP CONFIG ERROR]\n" + problems.map((p) => " - " + p).join("\n"));
      process.exit(1);
    }
  }
}
