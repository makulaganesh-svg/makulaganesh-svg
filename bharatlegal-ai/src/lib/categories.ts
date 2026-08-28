import type { CategorySlug } from "./types";

export interface CategoryDef {
  slug: CategorySlug;
  label: string;
  description: string;
  financial: boolean;
}

export const CATEGORIES: CategoryDef[] = [
  { slug: "upi-fraud", label: "UPI Fraud", description: "Unauthorised or fraudulent UPI transactions", financial: true },
  { slug: "banking-fraud", label: "Banking Fraud", description: "Unauthorised net-banking or bank account transactions", financial: true },
  { slug: "online-scam", label: "Online Scam", description: "General scams conducted online", financial: true },
  { slug: "investment-fraud", label: "Investment Fraud", description: "Fake trading, stock or investment schemes", financial: true },
  { slug: "card-fraud", label: "Credit/Debit Card Fraud", description: "Unauthorised card transactions", financial: true },
  { slug: "otp-fraud", label: "OTP Fraud", description: "Fraud involving a shared or stolen OTP", financial: true },
  { slug: "phishing", label: "Phishing", description: "Fake links, emails or messages seeking your details", financial: false },
  { slug: "account-hacking", label: "Account Hacking", description: "Unauthorised access to an online account", financial: false },
  { slug: "identity-theft", label: "Identity Theft", description: "Misuse of your personal identity or documents", financial: false },
  { slug: "social-media-fraud", label: "Social Media Fraud", description: "Fraud via Facebook, Instagram, WhatsApp etc.", financial: false },
  { slug: "cyber-harassment", label: "Cyber Harassment", description: "Online harassment, stalking or abuse", financial: false },
  { slug: "online-blackmail", label: "Online Blackmail", description: "Extortion, sextortion or threats online", financial: false },
  { slug: "ecommerce-fraud", label: "E-Commerce Fraud", description: "Fraud on shopping websites or apps", financial: true },
  { slug: "job-fraud", label: "Job Fraud", description: "Fake job offers or recruitment scams", financial: true },
  { slug: "loan-app-fraud", label: "Loan App Fraud", description: "Predatory or fraudulent instant-loan apps", financial: true },
  { slug: "crypto-fraud", label: "Crypto / Digital Asset Fraud", description: "Cryptocurrency or digital-asset scams", financial: true },
  { slug: "other", label: "Other Cybercrime", description: "Any other cybercrime not listed above", financial: false },
];

export function getCategory(slug: string): CategoryDef | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export function isFinancialCategory(slug: string): boolean {
  return getCategory(slug)?.financial ?? false;
}
