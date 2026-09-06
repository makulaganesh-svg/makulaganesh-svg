import { Router } from "express";
import { requireAuth, requireAdmin, AuthedRequest } from "../middleware/auth";
import { alertsLogRepo, auditLogRepo, providerHealthRepo } from "../db/repo";
import { getActiveProviderInfo } from "../providers";
import { config } from "../config/env";
import { isPushConfigured } from "../services/pushService";
import { db } from "../db/index";

export const adminRouter = Router();

adminRouter.use(requireAuth, requireAdmin);

/** Admin console overview (section 22): API health, freshness, alert counts,
 * push status, recent alerts, and audit log. Never exposes a way to
 * fabricate an "official" warning - only real config toggles and demo/test
 * data clearly marked as such. */
adminRouter.get("/overview", (_req, res) => {
  const health = providerHealthRepo.get();
  const userCount = (db.prepare("SELECT COUNT(*) as c FROM users").get() as any).c;
  const activeAlertCount = (
    db
      .prepare("SELECT COUNT(*) as c FROM alerts_log WHERE created_at > datetime('now', '-24 hours')")
      .get() as any
  ).c;

  res.json({
    provider: getActiveProviderInfo(),
    dataProviderMode: config.dataProvider,
    apiHealth: {
      lastSuccessAt: health.last_success_at,
      lastFailureAt: health.last_failure_at,
      lastFailureReason: health.last_failure_reason,
      consecutiveFailures: health.consecutive_failures,
      totalRequests: health.total_requests,
      totalFailures: health.total_failures,
      failureRate: health.total_requests > 0 ? health.total_failures / health.total_requests : 0,
    },
    pushConfigured: isPushConfigured(),
    userCount,
    alertsLast24h: activeAlertCount,
    totalAlertsLogged: alertsLogRepo.count(),
    thresholds: {
      riskRadiusNearbyKm: config.risk.nearbyKm,
      riskRadiusModerateKm: config.risk.moderateKm,
      riskRadiusFarKm: config.risk.farKm,
      staleAfterMinutes: config.staleness.staleAfterMinutes,
      criticalStaleAfterMinutes: config.staleness.criticalStaleAfterMinutes,
    },
    rateLimit: config.rateLimit,
  });
});

adminRouter.get("/alerts", (_req, res) => {
  res.json({ alerts: alertsLogRepo.recent(null, 200) });
});

adminRouter.get("/audit-log", (_req, res) => {
  res.json({ entries: auditLogRepo.recent(200) });
});
