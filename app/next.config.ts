import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // "standalone" = small Docker image for Kubernetes (see docs/08-deploy.md)
  output: "standalone",
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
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
