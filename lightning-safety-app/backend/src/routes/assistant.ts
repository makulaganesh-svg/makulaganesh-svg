import { Router } from "express";
import { z } from "zod";
import { validateBody } from "../middleware/validate";
import { getWarningsNear } from "../providers";
import { computeRiskAssessment, buildUnavailableAssessment } from "../services/riskEngine";
import { providerHealthRepo } from "../db/repo";
import { getActiveProviderInfo } from "../providers";
import { ProviderError } from "../providers/DataProvider";

export const assistantRouter = Router();

const schema = z.object({
  question: z.string().min(1).max(500),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
});

/**
 * Rule-based "AI Safety Assistant" (section 13). Deliberately NOT a general
 * LLM wired to fabricate confidence: every answer is grounded in the same
 * risk engine the rest of the app uses, and it explicitly says so when data
 * is unavailable or stale rather than guessing.
 */
assistantRouter.post("/ask", validateBody(schema), async (req, res) => {
  const { lat, lon } = req.body;
  const point = { lat, lon };

  let assessment;
  try {
    const fetchResult = await getWarningsNear(point);
    providerHealthRepo.recordSuccess();
    assessment = computeRiskAssessment(point, fetchResult);
  } catch (err) {
    providerHealthRepo.recordFailure(err instanceof ProviderError ? err.message : "Unknown error");
    const health = providerHealthRepo.get();
    assessment = buildUnavailableAssessment(
      health.last_success_at ? { receivedAt: health.last_success_at, source: getActiveProviderInfo().name } : null,
    );
  }

  let answer: string;
  if (assessment.dataUnavailable) {
    answer =
      "I cannot confirm current lightning conditions because fresh official data is unavailable right now. " +
      "As a general precaution, avoid open fields, isolated trees, and exposed high ground during unsettled weather, and check an official source directly if you need certainty.";
  } else if (assessment.isStale) {
    answer =
      `The most recent data I have (last updated ${assessment.receivedAt}) shows "${assessment.riskLevel}" risk, ` +
      `but that data is older than usual, so I can't fully confirm it reflects current conditions. ${assessment.whatShouldIDo}`;
  } else {
    answer = `Current risk near your location is ${assessment.riskLevel}. ${assessment.whatIsHappening} ${assessment.whatShouldIDo}`;
  }

  res.json({
    answer,
    assessment: {
      riskLevel: assessment.riskLevel,
      source: assessment.source,
      issuedAt: assessment.issuedAt,
      validUntil: assessment.validUntil,
      isStale: assessment.isStale,
      dataUnavailable: assessment.dataUnavailable,
      isDemoData: assessment.isDemoData,
    },
  });
});
