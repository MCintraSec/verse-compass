import type { NextConfig } from "next";

// Next.js needs inline scripts and styles. Everything else must come from this site.
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const config: NextConfig = {
  poweredByHeader: false,
  // One build process per core can run a small server out of memory.
  experimental: { cpus: 2 },
  // These load native binaries or data files at runtime, so they must not be bundled.
  serverExternalPackages: ["better-sqlite3", "sqlite-vec", "@huggingface/transformers", "eld"],
  // Development tools need looser rules than the live site.
  headers: async () =>
    process.env.NODE_ENV === "production" ? [{ source: "/:path*", headers: SECURITY_HEADERS }] : [],
};

export default config;
