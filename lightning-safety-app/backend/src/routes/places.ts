import { Router } from "express";
import locations from "../data/india-locations.json";

export const placesRouter = Router();

/** Village/District/City search (section 18). Backed by a small curated
 * reference list of approximate state/district/city centroids - NOT an
 * exhaustive official gazetteer. See README "Known limitations". */
placesRouter.get("/search", (req, res) => {
  const q = String(req.query.q ?? "").trim().toLowerCase();
  if (q.length < 2) {
    return res.json({ results: [] });
  }
  const results = (locations as any[])
    .filter(
      (loc) =>
        loc.state.toLowerCase().includes(q) ||
        loc.district.toLowerCase().includes(q) ||
        loc.city.toLowerCase().includes(q),
    )
    .slice(0, 20);
  res.json({ results });
});

placesRouter.get("/states", (_req, res) => {
  const states = Array.from(new Set((locations as any[]).map((l) => l.state))).sort();
  res.json({ states });
});
