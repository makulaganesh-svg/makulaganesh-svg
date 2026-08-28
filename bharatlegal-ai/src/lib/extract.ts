import type { CategorySlug, ComplaintFacts } from "./types";
import { CATEGORIES } from "./categories";

const KEYWORD_MAP: Array<{ slug: CategorySlug; keywords: RegExp }> = [
  { slug: "upi-fraud", keywords: /\bupi\b|\bgpay\b|google pay|phonepe|paytm|bhim/i },
  { slug: "card-fraud", keywords: /debit card|credit card|\bcvv\b|card swipe/i },
  { slug: "otp-fraud", keywords: /\botp\b/i },
  { slug: "banking-fraud", keywords: /net banking|bank account|neft|imps|rtgs/i },
  { slug: "investment-fraud", keywords: /invest|trading|stock tips|mutual fund|forex/i },
  { slug: "crypto-fraud", keywords: /crypto|bitcoin|usdt|binance|wallet address/i },
  { slug: "loan-app-fraud", keywords: /loan app|instant loan|lending app/i },
  { slug: "job-fraud", keywords: /job offer|work from home|part[\s-]?time job|recruitment/i },
  { slug: "ecommerce-fraud", keywords: /amazon|flipkart|online order|shopping site|delivery scam/i },
  { slug: "phishing", keywords: /phishing|fake link|suspicious link|clicked a link/i },
  { slug: "account-hacking", keywords: /account (was )?hacked|unauthorised login|account compromised/i },
  { slug: "identity-theft", keywords: /identity theft|aadhaar misuse|pan card misuse|fake id/i },
  { slug: "social-media-fraud", keywords: /facebook|instagram|whatsapp|social media/i },
  { slug: "cyber-harassment", keywords: /harass|stalk|threaten(ed)? me|abusive messages/i },
  { slug: "online-blackmail", keywords: /blackmail|extort|sextortion|leak my photos|nude/i },
  { slug: "online-scam", keywords: /scam|cheated|fraud(ed)?/i },
];

export function classifyCategory(text: string): CategorySlug | null {
  for (const { slug, keywords } of KEYWORD_MAP) {
    if (keywords.test(text)) return slug;
  }
  return null;
}

export function categoryLabelOrOther(slug: CategorySlug | null): CategorySlug {
  if (!slug) return "other";
  return CATEGORIES.some((c) => c.slug === slug) ? slug : "other";
}

/**
 * Best-effort, regex-based fact extraction from free text. This is a
 * transparent heuristic, not a claim of full natural-language understanding —
 * every value it fills in must still be reviewed and confirmed by the user.
 * If ANTHROPIC_API_KEY is configured, extractFactsWithAI (lib/ai.ts) can
 * replace/augment this for higher accuracy.
 */
export function extractFactsHeuristic(text: string): Partial<ComplaintFacts> {
  const facts: Partial<ComplaintFacts> = {};

  const amountMatch = text.match(/(?:rs\.?|inr|₹)\s?([\d,]+(?:\.\d{1,2})?)/i);
  if (amountMatch) facts.amountInvolved = amountMatch[1].replace(/,/g, "");

  const txnMatch = text.match(/\b(?:txn|transaction|utr|ref(?:erence)?)\s*(?:id|no\.?|number)?[:\s#-]*([a-z0-9]{6,25})\b/i);
  if (txnMatch) facts.transactionId = txnMatch[1].toUpperCase();

  const upiMatch = text.match(/\b[\w.\-]{2,256}@[a-z]{2,64}\b/i);
  if (upiMatch) facts.upiId = upiMatch[0];

  const phoneMatch = text.match(/\b(?:\+91[\s-]?)?[6-9]\d{9}\b/);
  if (phoneMatch) facts.suspectPhone = phoneMatch[0];

  const dateMatch = text.match(
    /\b(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{4}-\d{2}-\d{2}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2},?\s*\d{4})\b/i
  );
  if (dateMatch) facts.incidentDate = dateMatch[1];

  facts.whatHappened = text.trim();

  return facts;
}
