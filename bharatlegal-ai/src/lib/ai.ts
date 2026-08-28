import type { CategorySlug, ComplaintFacts } from "./types";
import { CATEGORIES } from "./categories";
import { classifyCategory, categoryLabelOrOther, extractFactsHeuristic } from "./extract";

export interface FactExtractionResult {
  facts: Partial<ComplaintFacts>;
  suggestedCategory: CategorySlug;
  method: "ai" | "heuristic";
}

const VALID_SLUGS = CATEGORIES.map((c) => c.slug);

/**
 * Extracts structured complaint facts from a user's free-text/voice-transcribed
 * description. Uses the Claude API when ANTHROPIC_API_KEY is configured for
 * genuine natural-language understanding; otherwise falls back to transparent
 * regex heuristics (lib/extract.ts). Either way, every field is presented back
 * to the user to confirm or correct before it is stored — nothing here is
 * final without human review.
 */
export async function extractFacts(text: string): Promise<FactExtractionResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (apiKey) {
    try {
      const aiResult = await extractFactsWithClaude(text, apiKey);
      if (aiResult) return aiResult;
    } catch {
      // Fall through to the heuristic extractor — never block the user's
      // complaint on an AI-provider outage.
    }
  }

  const facts = extractFactsHeuristic(text);
  const suggestedCategory = categoryLabelOrOther(classifyCategory(text));
  return { facts, suggestedCategory, method: "heuristic" };
}

async function extractFactsWithClaude(
  text: string,
  apiKey: string
): Promise<FactExtractionResult | null> {
  const schemaFields = [
    "fullName", "mobile", "email", "state", "district", "incidentDate", "incidentTime",
    "location", "amountInvolved", "transactionId", "upiId", "bankName", "suspectPhone",
    "suspectPlatform", "suspectInfo", "whatHappened", "previousComplaint", "evidenceAvailable",
  ];

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-5",
      max_tokens: 1024,
      system:
        "You extract facts for an Indian cybercrime complaint from a citizen's own description. " +
        "Only extract facts explicitly present in the text — never invent, guess, or infer amounts, " +
        "names, dates or IDs that are not stated. Respond with ONLY a JSON object with two keys: " +
        `"category" (one of: ${VALID_SLUGS.join(", ")}) and "facts" (an object using only these keys: ` +
        `${schemaFields.join(", ")} — omit any key not explicitly present in the text).`,
      messages: [{ role: "user", content: text }],
    }),
  });

  if (!response.ok) return null;
  const data = await response.json();
  const content = data?.content?.[0]?.text;
  if (typeof content !== "string") return null;

  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;
  const parsed = JSON.parse(jsonMatch[0]);

  const suggestedCategory = categoryLabelOrOther(parsed.category ?? null);
  const facts: Partial<ComplaintFacts> = {};
  if (parsed.facts && typeof parsed.facts === "object") {
    for (const key of schemaFields) {
      const value = parsed.facts[key];
      if (typeof value === "string" && value.trim().length > 0) {
        (facts as Record<string, string>)[key] = value.trim();
      }
    }
  }

  return { facts, suggestedCategory, method: "ai" };
}
