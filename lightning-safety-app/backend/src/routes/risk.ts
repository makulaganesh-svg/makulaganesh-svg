import { Router } from "express";
import { z } from "zod";
import { validateQuery } from "../middleware/validate";
import { optionalAuth, AuthedRequest } from "../middleware/auth";
import { getWarningsNear, getActiveProviderInfo } from "../providers";
import { computeRiskAssessment, buildUnavailableAssessment } from "../services/riskEngine";
import { evaluateAlerts } from "../services/alertEngine";
import { locationRepo, settingsRepo, alertsLogRepo, providerHealthRepo } from "../db/repo";
import { riskSnapshotRepo } from "../db/riskSnapshot";
import { sendPushToUser } from "../services/pushService";
import { ProviderError } from "../providers/DataProvider";

export const riskRouter = Router();

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  accuracy: z.coerce.number().optional(),
});

riskRouter.get("/", optionalAuth, validateQuery(querySchema), async (req: AuthedRequest, res) => {
  const { lat, lon, accuracy } = (req as any).validatedQuery as z.infer<typeof querySchema>;
  const point = { lat, lon };

  // Low-accuracy GPS warning: still compute risk, but tell the frontend so it
  // can warn the user rather than silently presenting an over-confident result.
  const lowAccuracy = typeof accuracy === "number" && accuracy > 1000;

  let assessment;
  try {
    const fetchResult = await getWarningsNear(point);
    providerHealthRepo.recordSuccess();
    assessment = computeRiskAssessment(point, fetchResult);
  } catch (err) {
    providerHealthRepo.recordFailure(err instanceof ProviderError ? err.message : "Unknown provider error");
    const health = providerHealthRepo.get();
    assessment = buildUnavailableAssessment(
      health.last_success_at ? { receivedAt: health.last_success_at, source: getActiveProviderInfo().name } : null,
    );
  }

  if (req.user) {
    locationRepo.upsert(req.user.id, lat, lon, accuracy ?? null);
    const settings = settingsRepo.get(req.user.id);
    const previous = riskSnapshotRepo.get(req.user.id);
    const events = evaluateAlerts(previous, assessment, settings);

    for (const event of events) {
      alertsLogRepo.insert(req.user.id, event);
      sendPushToUser(req.user.id, event).catch(() => void 0);
    }

    riskSnapshotRepo.set(req.user.id, {
      riskLevel: assessment.riskLevel,
      dataUnavailable: assessment.dataUnavailable,
      source: assessment.source,
      nearestWarningId: assessment.nearestWarning?.id ?? null,
    });
  }

  res.json({ assessment, lowAccuracy, providerInfo: getActiveProviderInfo() });
});
