import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireAdmin, AuthedRequest } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { alertsLogRepo, auditLogRepo } from "../db/repo";
import { sendPushToUser } from "../services/pushService";
import { AlertEvent } from "../services/alertEngine";
import { RiskLevel } from "../types/domain";

export const alertsRouter = Router();

alertsRouter.get("/", requireAuth, (req: AuthedRequest, res) => {
  const alerts = alertsLogRepo.recent(req.user!.id, 50);
  res.json({ alerts });
});

const testAlertSchema = z.object({
  severity: z.enum(["GREEN", "YELLOW", "ORANGE", "RED"]),
});

/** Admin-only, development/staging test mode (section 26). Every simulated
 * alert is hard-tagged isTest=true and titled "TEST ALERT" so it can never
 * be confused with a production warning. */
alertsRouter.post(
  "/test",
  requireAuth,
  requireAdmin,
  validateBody(testAlertSchema),
  async (req: AuthedRequest, res) => {
    const severity = req.body.severity as RiskLevel;
    const event: AlertEvent = {
      id: `test-${Date.now()}`,
      kind: "NEW_WARNING",
      severity,
      isCritical: severity === "RED",
      title: `TEST ALERT - ${severity}`,
      body: `This is a simulated TEST ALERT at ${severity} severity, triggered by an administrator. It is not a real weather warning.`,
      source: "Admin Test Mode",
      issuedAt: new Date().toISOString(),
      validUntil: new Date(Date.now() + 30 * 60_000).toISOString(),
      isTest: true,
      createdAt: new Date().toISOString(),
    };
    alertsLogRepo.insert(req.user!.id, event);
    auditLogRepo.insert(req.user!.id, "TEST_ALERT_SENT", { severity });
    await sendPushToUser(req.user!.id, event).catch(() => void 0);
    res.status(201).json({ alert: event });
  },
);
