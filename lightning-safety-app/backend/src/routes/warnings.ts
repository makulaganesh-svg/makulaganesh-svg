import { Router } from "express";
import { z } from "zod";
import { validateQuery } from "../middleware/validate";
import { getWarningsNear, getActiveProviderInfo } from "../providers";
import { ProviderError } from "../providers/DataProvider";
import { providerHealthRepo } from "../db/repo";

export const warningsRouter = Router();

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
});

/** Map data layer: returns official/demo warning areas near a point, each
 * tagged with source + timestamp per section 8 requirements. Never returns
 * fabricated lightning strike points. */
warningsRouter.get("/", validateQuery(querySchema), async (req, res) => {
  const { lat, lon } = (req as any).validatedQuery as z.infer<typeof querySchema>;
  try {
    const result = await getWarningsNear({ lat, lon });
    providerHealthRepo.recordSuccess();
    res.json({
      warnings: result.warnings,
      lightningActivity: result.lightningActivity,
      source: result.source,
      attribution: result.attribution,
      sourceTimestamp: result.sourceTimestamp,
      receivedAt: result.receivedAt,
      isDemoData: result.isDemoData,
      providerInfo: getActiveProviderInfo(),
    });
  } catch (err) {
    providerHealthRepo.recordFailure(err instanceof ProviderError ? err.message : "Unknown provider error");
    res.status(503).json({
      error: "LIVE OFFICIAL WEATHER DATA IS TEMPORARILY UNAVAILABLE.",
      warnings: [],
      lightningActivity: [],
    });
  }
});
