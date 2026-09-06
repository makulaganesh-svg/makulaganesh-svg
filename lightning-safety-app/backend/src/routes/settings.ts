import { Router } from "express";
import { z } from "zod";
import { requireAuth, AuthedRequest } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { settingsRepo } from "../db/repo";

export const settingsRouter = Router();

settingsRouter.get("/", requireAuth, (req: AuthedRequest, res) => {
  res.json({ settings: settingsRepo.get(req.user!.id) });
});

const SUPPORTED_LANGUAGES = [
  "en", "hi", "te", "ta", "kn", "ml", "mr", "bn", "gu", "pa", "or",
] as const;

const settingsSchema = z.object({
  language: z.enum(SUPPORTED_LANGUAGES).optional(),
  units: z.enum(["metric", "imperial"]).optional(),
  alertsEnabled: z.boolean().optional(),
  nonCriticalAlertsEnabled: z.boolean().optional(),
  alertDistancePreference: z.enum(["nearby", "moderate", "far"]).optional(),
  soundEnabled: z.boolean().optional(),
  vibrationEnabled: z.boolean().optional(),
});

settingsRouter.patch("/", requireAuth, validateBody(settingsSchema), (req: AuthedRequest, res) => {
  const updated = settingsRepo.update(req.user!.id, req.body);
  res.json({ settings: updated });
});
