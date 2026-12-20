import type { NextConfig } from "next";

// STATIC_EXPORT=1 writes a fully static site to out/ (any static host).
// Without it, `next build && next start` serves the same prerendered pages.
const isExport = process.env.STATIC_EXPORT === "1";

// Security headers for `next start`. The site has no user accounts, forms or third-party scripts,
// so the policy can stay strict: only this origin, no framing, no plugins.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'", // Next.js streams inline bootstrap scripts
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  ...(isExport ? { output: "export" as const } : {}),
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
  reactStrictMode: true,
  // headers() does not apply to a static export; static hosts set these in their own config.
  ...(isExport ? {} : { headers: async () => [{ source: "/:path*", headers: securityHeaders }] }),
};

export default nextConfig;
