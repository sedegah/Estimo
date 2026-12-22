import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  // The PDF route reads the system typeface from /public at runtime.
  outputFileTracingIncludes: {
    "/api/estimates/pdf": ["./public/fonts/**"],
  },
  async redirects() {
    return [
      { source: "/sign-in", destination: "/signin", permanent: true },
      { source: "/sign-up", destination: "/signup", permanent: true },
      { source: "/catalog", destination: "/catalogue", permanent: true },
      { source: "/home", destination: "/", permanent: true },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        // The admin console stays hosted on its Cloudflare Worker; Vercel supplies
        // the admin.estimo.live front door so production Clerk accepts the origin.
        {
          source: "/:path*",
          has: [{ type: "host", value: "admin.estimo.live" }],
          destination: "https://estimo-console-k7m2q9.sedegahkimathi.workers.dev/:path*",
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      {
        // Admin HTML is served from the Cloudflare Worker and changes chunk hashes on
        // every worker deploy; never let Vercel cache proxied admin HTML pages.
        source: "/((?!_next/static|brand|fonts|favicon\\.ico).*)",
        has: [{ type: "host", value: "admin.estimo.live" }],
        headers: [{ key: "Cache-Control", value: "no-store, must-revalidate" }],
      },
    ];
  },
};

export default nextConfig;
