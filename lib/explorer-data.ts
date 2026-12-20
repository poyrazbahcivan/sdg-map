import { getGoals, getSummary } from "./data";
import type { ExplorerCountry, ExplorerGoal } from "@/components/explorer/model";

export function explorerCountries(): ExplorerCountry[] {
  return getSummary().map((c) => ({
    iso3: c.iso3,
    iso2: c.iso2,
    name: c.name,
    region: c.region,
    score: c.score,
    rank: c.rank,
    g: c.g,
  }));
}

export function explorerGoals(): ExplorerGoal[] {
  return getGoals().map((g) => ({ id: g.id, title: g.title, color: g.color }));
}
