import { Router } from "express";
import { getActiveProviderInfo } from "../providers";
import { providerHealthRepo } from "../db/repo";

export const healthRouter = Router();

healthRouter.get("/", (_req, res) => {
  const health = providerHealthRepo.get();
  res.json({
    status: "ok",
    time: new Date().toISOString(),
    provider: getActiveProviderInfo(),
    lastSuccessfulFetch: health.last_success_at,
  });
});
