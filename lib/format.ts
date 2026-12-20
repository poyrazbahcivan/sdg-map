import type { Rating, Trend } from "./types";

export const RATING_ORDER: Rating[] = ["achieved", "challenges", "significant", "major", "na"];

export const RATING_LABEL: Record<Rating, string> = {
  achieved: "Goal achieved",
  challenges: "Challenges remain",
  significant: "Significant challenges",
  major: "Major challenges",
  na: "Insufficient data",
};

export const RATING_SHORT: Record<Rating, string> = {
  achieved: "Achieved",
  challenges: "Challenges remain",
  significant: "Significant",
  major: "Major",
  na: "No data",
};

export const TREND_LABEL: Record<Trend, string> = {
  onTrack: "On track or maintaining achievement",
  improving: "Moderately improving",
  stagnating: "Stagnating",
  decreasing: "Decreasing",
  na: "Trend not available",
};

export const TREND_SHORT: Record<Trend, string> = {
  onTrack: "On track",
  improving: "Improving",
  stagnating: "Stagnating",
  decreasing: "Decreasing",
  na: "No trend",
};

export const RATING_VAR: Record<Rating, string> = {
  achieved: "var(--color-rating-achieved)",
  challenges: "var(--color-rating-challenges)",
  significant: "var(--color-rating-significant)",
  major: "var(--color-rating-major)",
  na: "var(--color-rating-na)",
};

/** Stepped classes for the SDG Index map: under 50, 50s, 60s, 70s, 80+. */
export const INDEX_BREAKS = [50, 60, 70, 80];
export const INDEX_CLASS_LABEL = ["Under 50", "50 to 60", "60 to 70", "70 to 80", "80 and over"];
export const INDEX_VAR = [1, 2, 3, 4, 5].map((i) => `var(--color-index-c${i})`);

export function indexClass(score: number | null | undefined): number {
  if (score == null) return -1;
  let k = 0;
  while (k < INDEX_BREAKS.length && score >= INDEX_BREAKS[k]) k++;
  return k;
}

export function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export function fmtScore(n: number | null | undefined, digits = 1): string {
  return n == null ? "n/a" : n.toFixed(digits);
}

export function fmtNumber(n: number | null | undefined): string {
  if (n == null) return "n/a";
  const abs = Math.abs(n);
  const digits = abs >= 1000 ? 0 : abs >= 100 ? 1 : abs >= 10 ? 1 : abs >= 1 ? 2 : 3;
  return n.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: 0 });
}

export function fmtPopulation(n: number | null | undefined): string {
  if (n == null) return "n/a";
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} billion`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e8 ? 0 : 1)} million`;
  if (n >= 1e3) return `${Math.round(n / 1e3).toLocaleString("en-US")} thousand`;
  return n.toLocaleString("en-US");
}

export function signed(n: number, digits = 1): string {
  const v = n.toFixed(digits);
  return n > 0 ? `+${v}` : n < 0 ? `\u2212${v.slice(1)}` : v;
}

export const slugOf = (iso3: string) => iso3.toLowerCase();

/** Text colour for a label on a solid fill: ink or white, whichever has more contrast (WCAG). */
export function onColor(hex: string): string {
  const v = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(v.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const white = 1.05 / (L + 0.05);
  const ink = (L + 0.05) / 0.0599; // #15171A luminance ~0.0099
  return white >= ink ? "#FFFFFF" : "#15171A";
}
