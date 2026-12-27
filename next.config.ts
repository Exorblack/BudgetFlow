import type { NextConfig } from "next";

const isGithubPages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = isGithubPages
  ? {
      // Static export for GitHub Pages (see .github/workflows/pages.yml).
      output: "export",
      basePath: "/BudgetFlow",
      assetPrefix: "/BudgetFlow/",
      images: {
        unoptimized: true,
      },
      trailingSlash: true,
    }
  : {
      /* config options here */
      experimental: {
        agentFeedback: true,
      },
      cacheComponents: true,
      partialPrefetching: true,
      reactCompiler: true,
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
