import type { NextConfig } from "next";

// Empty string / "/" = no basePath (hostname root). Unset defaults to /admin for local Envoy.
const rawBase = process.env.NEXT_PUBLIC_BASE_PATH;
const basePath =
  rawBase === "" || rawBase === "/"
    ? undefined
    : rawBase === undefined
      ? "/admin"
      : rawBase;

const nextConfig: NextConfig = {
  ...(basePath ? { basePath } : {}),
  output: "standalone",

  images: {
    unoptimized: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
};

export default nextConfig;
