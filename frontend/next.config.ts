import type { NextConfig } from "next";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH;
/** Delphic gateway (server.delphic.studio via IP). Used only for local `next.dev` rewrites. */
const gatewayOrigin =
  process.env.DELPHIC_GATEWAY_ORIGIN?.replace(/\/$/, "") ||
  "http://8.138.89.161:24080";

// Static export cannot host /api/langgraph proxy. Opt in with NEXT_OUTPUT=export for CF Pages.
const useStaticExport = process.env.NEXT_OUTPUT === "export";

const nextConfig: NextConfig = {
  ...(basePath ? { basePath } : {}),
  ...(useStaticExport ? { output: "export" as const } : {}),
  // Admin business API → gateway. LangGraph stays on /api/langgraph (App Router).
  async rewrites() {
    if (process.env.NODE_ENV === "production") return [];
    return [
      {
        source: "/api/dashboard",
        destination: `${gatewayOrigin}/admin/api/dashboard`,
      },
      {
        source: "/api/fund-flows",
        destination: `${gatewayOrigin}/admin/api/fund-flows`,
      },
      {
        source: "/api/fund-flows/:path*",
        destination: `${gatewayOrigin}/admin/api/fund-flows/:path*`,
      },
      {
        source: "/api/exhibitions",
        destination: `${gatewayOrigin}/admin/api/exhibitions`,
      },
      {
        source: "/api/exhibitions/:path*",
        destination: `${gatewayOrigin}/admin/api/exhibitions/:path*`,
      },
      {
        source: "/api/files",
        destination: `${gatewayOrigin}/admin/api/files`,
      },
      {
        source: "/api/files/:path*",
        destination: `${gatewayOrigin}/admin/api/files/:path*`,
      },
      {
        source: "/api/services",
        destination: `${gatewayOrigin}/admin/api/services`,
      },
      {
        source: "/api/services/:path*",
        destination: `${gatewayOrigin}/admin/api/services/:path*`,
      },
    ];
  },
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
