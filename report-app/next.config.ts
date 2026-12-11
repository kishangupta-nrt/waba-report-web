import type { NextConfig } from "next";

/**
 * Static export of the shared dashboard for GitHub Pages.
 *
 * The site is published as a project page, so assets must be prefixed with the
 * repository name. Override with NEXT_PUBLIC_BASE_PATH="" for local previews.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "/waba-report-web";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
  experimental: {
    // The report app reuses components and data from the repository root.
    externalDir: true,
  },
};

export default nextConfig;
