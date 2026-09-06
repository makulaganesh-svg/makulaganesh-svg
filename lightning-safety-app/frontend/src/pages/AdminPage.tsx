import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api, type RiskLevel } from "../lib/api";

export function AdminPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [overview, setOverview] = useState<Record<string, any> | null>(null);
  const [auditLog, setAuditLog] = useState<any[]>([]);
  const [testResult, setTestResult] = useState<string | null>(null);

  useEffect(() => {
    if (user?.role !== "admin") return;
    api.adminOverview().then(setOverview);
    api.adminAuditLog().then((r) => setAuditLog(r.entries));
  }, [user]);

  if (!user) {
    return (
      <div className="text-sm">
        Admin sign-in required. <Link to="/login" className="underline">Go to login</Link>
      </div>
    );
  }
  if (user.role !== "admin") {
    return <div className="text-sm">This account does not have admin access.</div>;
  }

  async function sendTest(severity: RiskLevel) {
    const res = await api.sendTestAlert(severity);
    setTestResult(JSON.stringify(res.alert, null, 2));
  }

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-xl font-bold">{t("admin.title")}</h1>

      {overview && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Metric label={t("admin.apiHealth")} value={overview.apiHealth.consecutiveFailures === 0 ? "OK" : "DEGRADED"} />
          <Metric label="Provider" value={overview.provider.name} />
          <Metric label={t("admin.dataFreshness")} value={overview.apiHealth.lastSuccessAt ? new Date(overview.apiHealth.lastSuccessAt).toLocaleTimeString() : "never"} />
          <Metric label={t("admin.activeAlerts")} value={String(overview.alertsLast24h)} />
          <Metric label="Total requests" value={String(overview.apiHealth.totalRequests)} />
          <Metric label="Failure rate" value={`${Math.round(overview.apiHealth.failureRate * 100)}%`} />
          <Metric label="Push configured" value={overview.pushConfigured ? "yes" : "no"} />
          <Metric label="Users" value={String(overview.userCount)} />
          <Metric label="Rate limit" value={`${overview.rateLimit.maxRequests}/${overview.rateLimit.windowMs / 1000}s`} />
        </div>
      )}

      <section className="rounded-xl border p-4" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        <div className="font-semibold mb-1">{t("admin.testMode")}</div>
        <p className="text-xs opacity-60 mb-3">{t("admin.testModeNotice")}</p>
        <div className="flex gap-2 flex-wrap">
          {(["GREEN", "YELLOW", "ORANGE", "RED"] as RiskLevel[]).map((sev) => (
            <button
              key={sev}
              onClick={() => sendTest(sev)}
              className="rounded-lg border px-3 py-1.5 text-sm font-semibold"
              style={{ borderColor: "var(--border)" }}
            >
              {sev}
            </button>
          ))}
        </div>
        {testResult && <pre className="text-xs mt-3 overflow-auto max-h-40">{testResult}</pre>}
      </section>

      <section className="rounded-xl border p-4" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        <div className="font-semibold mb-2">{t("admin.auditLog")}</div>
        <div className="flex flex-col gap-1 text-xs max-h-60 overflow-auto">
          {auditLog.map((entry) => (
            <div key={entry.id} className="border-b py-1" style={{ borderColor: "var(--border)" }}>
              <span className="opacity-60">{new Date(entry.created_at).toLocaleString()}</span> - {entry.action}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border p-3" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
      <div className="text-[10px] uppercase opacity-60">{label}</div>
      <div className="font-bold">{value}</div>
    </div>
  );
}
