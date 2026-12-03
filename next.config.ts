import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output: .next/standalone/server.js is what the Dockerfile runs on
  // Cloud Run. Vercel ignores this setting and uses its own Next.js builder, so
  // the same config works on both platforms.
  output: "standalone",
  poweredByHeader: false,
  // Cache Components / Partial Prefetching (create-next-app 16.5 defaults) are
  // intentionally OFF. The app is client-heavy with POST route handlers, so it
  // gains nothing, and the classic rendering model is what most coding agents
  // and teammates know. Decision recorded in docs/NOTES.md.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
