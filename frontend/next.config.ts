import type { NextConfig } from "next";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH;
/** Delphic gateway (server.delphic.studio via IP). Used only for local `next dev` rewrites. */
const gatewayOrigin =
  process.env.DELPHIC_GATEWAY_ORIGIN?.replace(/\/$/, "") ||
  "http://8.138.89.161:24080";

const nextConfig: NextConfig = {
  ...(basePath ? { basePath } : {}),
  // `next dev` proxies /api → gateway so the browser stays same-origin (no CORS).
  // Production static export ignores rewrites; cluster image uses its own API routes.
  async rewrites() {
    if (process.env.NODE_ENV === "production") return [];
    return [
      {
        source: "/api/:path*",
        destination: `${gatewayOrigin}/admin/api/:path*`,
      },
    ];
  },
  output: "export",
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
