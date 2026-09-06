import { useTranslation } from "react-i18next";
import type { RiskLevel } from "../lib/api";

const STYLE: Record<RiskLevel, { bg: string; fg: string; emoji: string }> = {
  GREEN: { bg: "var(--green-bg)", fg: "var(--green)", emoji: "🟢" },
  YELLOW: { bg: "var(--yellow-bg)", fg: "var(--yellow)", emoji: "🟡" },
  ORANGE: { bg: "var(--orange-bg)", fg: "var(--orange)", emoji: "🟠" },
  RED: { bg: "var(--red-bg)", fg: "var(--red)", emoji: "🔴" },
};

export function RiskBadge({ level, size = "large" }: { level: RiskLevel; size?: "large" | "small" }) {
  const { t } = useTranslation();
  const style = STYLE[level];
  const big = size === "large";
  return (
    <div
      className={`inline-flex items-center gap-3 rounded-2xl border ${big ? "px-6 py-4" : "px-3 py-1.5"}`}
      style={{ background: style.bg, color: style.fg, borderColor: style.fg }}
    >
      <span className={big ? "text-4xl" : "text-lg"}>{style.emoji}</span>
      <span className={`font-extrabold tracking-wide ${big ? "text-3xl" : "text-sm"}`}>
        {t(`risk.${level}`)}
      </span>
    </div>
  );
}
