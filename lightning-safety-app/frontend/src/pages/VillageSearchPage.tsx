import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useLocationContext } from "../context/LocationContext";

export function VillageSearchPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocationContext();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Array<{ state: string; district: string; city: string; lat: number; lon: number }>>([]);
  const [loading, setLoading] = useState(false);

  async function search(q: string) {
    setQuery(q);
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const res = await api.searchPlaces(q);
      setResults(res.results);
    } finally {
      setLoading(false);
    }
  }

  function pick(r: { state: string; district: string; city: string; lat: number; lon: number }) {
    location.setManualLocation(r.lat, r.lon, `${r.city}, ${r.district}, ${r.state}`);
    navigate("/");
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">{t("nav.villageSearch")}</h1>
      <input
        autoFocus
        value={query}
        onChange={(e) => search(e.target.value)}
        placeholder="State / District / City"
        className="rounded-xl border px-4 py-3 text-base"
        style={{ background: "var(--surface)", borderColor: "var(--border)", color: "var(--text)" }}
      />
      {loading && <div className="text-sm opacity-60">{t("common.loading")}</div>}
      <div className="flex flex-col gap-2">
        {results.map((r) => (
          <button
            key={`${r.state}-${r.district}-${r.city}`}
            onClick={() => pick(r)}
            className="text-left rounded-xl border px-4 py-3"
            style={{ background: "var(--surface)", borderColor: "var(--border)" }}
          >
            <div className="font-semibold">{r.city}</div>
            <div className="text-xs opacity-60">
              {r.district}, {r.state}
            </div>
          </button>
        ))}
      </div>
      <p className="text-xs opacity-50">
        Reference list of major state/district/city centroids for search convenience - not an exhaustive official
        gazetteer, and not precise to street level.
      </p>
    </div>
  );
}
