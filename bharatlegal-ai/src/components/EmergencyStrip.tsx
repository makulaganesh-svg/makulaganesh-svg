import { CYBER_FRAUD_HELPLINE } from "@/lib/portal";

/** Always visible, never buried inside a workflow — per the emergency-experience requirement. */
export default function EmergencyStrip() {
  return (
    <div className="bg-emergency text-white text-sm">
      <div className="mx-auto max-w-6xl px-4 py-2 flex flex-wrap items-center justify-center gap-2 text-center">
        <span className="font-semibold">Money just transferred, or fraud in progress?</span>
        <span>
          Call the official Cyber Fraud Helpline{" "}
          <a href={`tel:${CYBER_FRAUD_HELPLINE}`} className="underline font-bold">
            {CYBER_FRAUD_HELPLINE}
          </a>{" "}
          now — do not wait to finish this form first.
        </span>
      </div>
    </div>
  );
}
