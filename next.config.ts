import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export -> `out/` folder, deployed to Firebase Hosting.
  // All data is fetched in the browser from Supabase (protected by RLS).
  output: "export",
  images: { unoptimized: true },
  experimental: {
    agentFeedback: true,
  },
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
