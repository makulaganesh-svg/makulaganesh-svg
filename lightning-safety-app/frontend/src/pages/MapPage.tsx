import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { MapContainer, TileLayer, Marker, Popup, Circle } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import icon from "leaflet/dist/images/marker-icon.png";
import iconRetina from "leaflet/dist/images/marker-icon-2x.png";
import shadow from "leaflet/dist/images/marker-shadow.png";
import { useLocationContext } from "../context/LocationContext";
import { api, type NormalizedWarning } from "../lib/api";

L.Icon.Default.mergeOptions({ iconUrl: icon, iconRetinaUrl: iconRetina, shadowUrl: shadow });

const SEVERITY_COLOR: Record<string, string> = {
  GREEN: "#15803d",
  YELLOW: "#a16207",
  ORANGE: "#c2410c",
  RED: "#b91c1c",
};

export function MapPage() {
  const { t } = useTranslation();
  const location = useLocationContext();
  const [warnings, setWarnings] = useState<NormalizedWarning[]>([]);
  const [meta, setMeta] = useState<{ source: string; receivedAt: string; isDemoData: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!location.effective) return;
    api
      .getWarningsForMap(location.effective.lat, location.effective.lon)
      .then((res) => {
        setWarnings(res.warnings);
        setMeta({ source: res.source, receivedAt: res.receivedAt, isDemoData: res.isDemoData });
      })
      .catch((err) => setError(err.message));
  }, [location.effective?.lat, location.effective?.lon]);

  if (!location.effective) {
    const message =
      location.status === "requesting" || location.status === "idle"
        ? t("common.loading")
        : location.status === "denied"
          ? t("onboarding.deniedBody")
          : t("onboarding.unavailableBody");
    return <p className="text-sm opacity-70">{message}</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {meta?.isDemoData && (
        <div className="text-xs font-medium rounded-lg px-3 py-2" style={{ background: "var(--yellow-bg)", color: "var(--yellow)" }}>
          {t("common.demoDataNotice")}
        </div>
      )}
      {error && (
        <div className="text-xs font-medium rounded-lg px-3 py-2" style={{ background: "var(--red-bg)", color: "var(--red)" }}>
          {t("common.dataUnavailable")}
        </div>
      )}
      <div className="rounded-2xl overflow-hidden border" style={{ borderColor: "var(--border)", height: 420 }}>
        <MapContainer center={[location.effective.lat, location.effective.lon]} zoom={9} style={{ height: "100%", width: "100%" }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={[location.effective.lat, location.effective.lon]}>
            <Popup>{t("home.currentRisk")}</Popup>
          </Marker>
          {warnings.map((w) => (
            <Circle
              key={w.id}
              center={[w.center.lat, w.center.lon]}
              radius={w.radiusKm * 1000}
              pathOptions={{ color: SEVERITY_COLOR[w.severity] ?? "#666", fillOpacity: 0.15 }}
            >
              <Popup>
                <div className="text-sm">
                  <div className="font-bold">{w.headline}</div>
                  <div>{w.description}</div>
                  <div className="mt-1 text-xs opacity-70">
                    {t("common.source")}: {w.source}
                    <br />
                    {t("common.issued")}: {new Date(w.issuedAt).toLocaleString()}
                    <br />
                    {t("common.validUntil")}: {new Date(w.validUntil).toLocaleString()}
                  </div>
                </div>
              </Popup>
            </Circle>
          ))}
        </MapContainer>
      </div>
      {meta && (
        <p className="text-xs opacity-60">
          {t("common.source")}: {meta.source} · {t("common.lastUpdated")}: {new Date(meta.receivedAt).toLocaleString()}
        </p>
      )}
    </div>
  );
}
