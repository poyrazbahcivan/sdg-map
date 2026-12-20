import type { GoalCell, Rating } from "@/lib/types";
import { INDEX_CLASS_LABEL, INDEX_VAR, RATING_LABEL, RATING_ORDER, RATING_VAR, indexClass } from "@/lib/format";

export interface ExplorerCountry {
  iso3: string;
  iso2: string;
  name: string;
  region: string;
  score: number | null;
  rank: number | null;
  g: GoalCell[];
}

export interface ExplorerGoal {
  id: number;
  title: string;
  color: string;
}

/** mode 0 = SDG Index, 1..17 = goal. year null = latest edition. */
export interface View {
  mode: number;
  year: number | null;
}

export interface History {
  index: Record<string, (number | null)[]>;
  goals: Record<string, (number | null)[][]> | null;
}

export interface Bucket {
  key: string;
  label: string;
  color: string;
  dark: boolean;
  members: { iso3: string; value: number | null }[];
}

export const FIRST_YEAR = 2000;

/** Value shown for a country in this view (score), plus its bucket key. */
export function valueOf(c: ExplorerCountry, view: View, hist: History | null): { value: number | null; bucket: string } {
  if (view.mode === 0) {
    const v = view.year == null ? c.score : hist?.index[c.iso3]?.[view.year - FIRST_YEAR] ?? null;
    const k = indexClass(v);
    return { value: v, bucket: k < 0 ? "na" : `i${k}` };
  }
  const gi = view.mode - 1;
  if (view.year == null) {
    const [score, dash] = c.g[gi];
    return { value: score, bucket: dash };
  }
  const v = hist?.goals?.[c.iso3]?.[gi]?.[view.year - FIRST_YEAR] ?? null;
  const k = indexClass(v);
  return { value: v, bucket: k < 0 ? "na" : `i${k}` };
}

export function usesRatings(view: View) {
  return view.mode !== 0 && view.year == null;
}

export function bucketDefs(view: View): Omit<Bucket, "members">[] {
  if (usesRatings(view)) {
    return RATING_ORDER.map((r: Rating) => ({
      key: r,
      label: RATING_LABEL[r],
      color: RATING_VAR[r],
      dark: r === "challenges" || r === "significant" || r === "na",
    }));
  }
  const defs = INDEX_CLASS_LABEL.map((label, i) => ({ key: `i${i}`, label, color: INDEX_VAR[i], dark: i < 2 })).reverse();
  return [...defs, { key: "na", label: "No data", color: "var(--color-rating-na)", dark: true }];
}

export function colorFor(bucket: string): string {
  if (bucket === "na") return "var(--color-land-empty)";
  if (/^i\d$/.test(bucket)) return INDEX_VAR[Number(bucket.slice(1))];
  return RATING_VAR[bucket as Rating];
}

export function buildBuckets(countries: ExplorerCountry[], view: View, hist: History | null): Bucket[] {
  const defs = bucketDefs(view);
  const map = new Map<string, Bucket>(defs.map((d) => [d.key, { ...d, members: [] }]));
  for (const c of countries) {
    const { value, bucket } = valueOf(c, view, hist);
    map.get(bucket)?.members.push({ iso3: c.iso3, value });
  }
  for (const b of map.values()) b.members.sort((a, b2) => (b2.value ?? -1) - (a.value ?? -1));
  return defs.map((d) => map.get(d.key)!);
}

export function viewTitle(view: View, goals: ExplorerGoal[], edition: number) {
  const when = view.year == null ? `${edition} edition` : String(view.year);
  if (view.mode === 0) return { title: "SDG Index score", when };
  const g = goals[view.mode - 1];
  return { title: `Goal ${g.id}: ${g.title}`, when, measure: view.year == null ? "ratings" : "scores" };
}
