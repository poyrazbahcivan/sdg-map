export type Rating = "achieved" | "challenges" | "significant" | "major" | "na";
export type Trend = "onTrack" | "improving" | "stagnating" | "decreasing" | "na";

/** [goal score, dashboard rating, trend] */
export type GoalCell = [number | null, Rating, Trend];

export interface CountrySummary {
  iso3: string;
  iso2: string;
  name: string;
  region: string;
  population: number | null;
  score: number | null;
  rank: number | null;
  spillover: number | null;
  g: GoalCell[];
  /** Backdated SDG Index, one value per year from meta.years[0]. */
  hist: (number | null)[];
  /** Backdated rank, one value per meta.rankYears. */
  ranks: (number | null)[] | null;
}

export interface Goal {
  id: number;
  title: string;
  statement: string;
  color: string;
  indicators: string[];
}

export interface Indicator {
  code: string;
  goal: number;
  label: string;
  description: string | null;
  source: string | null;
  link: string | null;
  refYear: number | null;
  optimum: number | null;
  green: number | null;
  red: number | null;
  lower: number | null;
  global: boolean;
  spillover: boolean;
}

export interface CountryIndicator {
  code: string;
  goal: number;
  value: number;
  year: number | null;
  imputed: boolean;
  norm: number | null;
  dash: Rating;
  trend: Trend;
}

export interface CountryDetail {
  iso3: string;
  iso2: string;
  name: string;
  officialName: string;
  region: string;
  population: number | null;
  score: number | null;
  rank: number | null;
  spillover: number | null;
  spilloverRank: number | null;
  missing: number | null;
  goals: { score: number | null; dash: Rating; trend: Trend }[];
  indicators: CountryIndicator[];
  series: Record<string, [number, number][]>;
  history: { index: (number | null)[]; goals: (number | null)[][] };
  ranks: (number | null)[] | null;
}

export interface Meta {
  edition: number;
  title: string;
  publisher: string;
  citation: string;
  doi: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  downloadUrl: string;
  sha256: string;
  built: string;
  years: [number, number];
  rankYears: number[];
  countries: number;
  ranked: number;
  indicators: number;
}

export interface Aggregate {
  id: string;
  name: string;
  score: number | null;
  goals: (number | null)[];
}

export interface WorldShapes {
  width: number;
  height: number;
  countries: Record<string, { d: string; c: [number, number]; dot: boolean }>;
  other: string;
}
