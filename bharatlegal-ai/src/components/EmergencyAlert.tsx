import { CYBER_FRAUD_HELPLINE, OFFICIAL_PORTAL_URL } from "@/lib/portal";

export default function EmergencyAlert() {
  return (
    <div className="border-2 border-emergency bg-emergency-bg rounded-lg p-5 mb-6">
      <p className="font-display text-lg text-emergency">
        If money has just been transferred, or you are experiencing financial cyber fraud right
        now, contact the official Cyber Fraud Helpline{" "}
        <a href={`tel:${CYBER_FRAUD_HELPLINE}`} className="underline font-bold">
          {CYBER_FRAUD_HELPLINE}
        </a>{" "}
        as soon as possible.
      </p>
      <p className="text-sm text-emergency/90 mt-2">
        You can also report directly at{" "}
        <a href={OFFICIAL_PORTAL_URL} target="_blank" rel="noopener noreferrer" className="underline">
          {OFFICIAL_PORTAL_URL}
        </a>{" "}
        right now — completing this form is not required first. Fast reporting improves the chance
        that a bank can freeze funds in transit.
      </p>
    </div>
  );
}
