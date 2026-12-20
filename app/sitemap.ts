import type { MetadataRoute } from "next";
import { getGoals, getMeta, getSummary } from "@/lib/data";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = getMeta().built;
  const pages = ["", "rankings/", "goals/", "compare/", "methodology/", "data/", "about/"];
  return [
    ...pages.map((p) => ({ url: `${SITE_URL}/${p}`, lastModified, priority: p ? 0.7 : 1 })),
    ...getGoals().map((g) => ({ url: `${SITE_URL}/goals/${g.id}/`, lastModified, priority: 0.6 })),
    ...getSummary().map((c) => ({ url: `${SITE_URL}/country/${c.iso3.toLowerCase()}/`, lastModified, priority: 0.8 })),
  ];
}
