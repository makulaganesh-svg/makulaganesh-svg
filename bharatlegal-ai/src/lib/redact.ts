/**
 * Fraud-prevention safety net: BharatLegal AI never asks for UPI PIN, ATM
 * PIN, CVV, banking passwords or OTP. If a user pastes one into free text
 * anyway, strip it before it is ever stored or displayed.
 */
const SECRET_PATTERNS: RegExp[] = [
  /\b(otp|one[\s-]?time\s?password)\b[^\d]{0,20}(\d{4,8})/gi,
  /\b(cvv|cvc)\b[^\d]{0,10}(\d{3,4})/gi,
  /\b(atm\s?pin|upi\s?pin|debit\s?pin|card\s?pin|banking\s?password|net\s?banking\s?password|login\s?password)\b[^\n\d]{0,15}([\w@#$%^&*!-]{3,20})/gi,
];

export interface RedactResult {
  text: string;
  redacted: boolean;
}

export function redactSensitive(input: string): RedactResult {
  let redacted = false;
  let text = input;
  for (const pattern of SECRET_PATTERNS) {
    text = text.replace(pattern, (match, label: string) => {
      redacted = true;
      return `${label} [REDACTED — never share this, even here]`;
    });
  }
  return { text, redacted };
}
