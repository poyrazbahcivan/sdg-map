// Canonical origin for metadata, sitemap and social cards. Override at build time with SITE_URL.
export const SITE_URL = (process.env.SITE_URL || "https://sdg.poyraz.us").replace(/\/$/, "");
