import type { NextConfig } from "next";

/**
 * ValuBakery — backend / API. El cliente principal es la app nativa (Expo) y, en
 * desarrollo, la app web de Expo corre en otro puerto (p.ej. 8081) → habilitamos
 * CORS en `/api/*`. Es declarativo (no toca el body, a diferencia de un
 * middleware) y cubre también el preflight OPTIONS. El auth va por Bearer token
 * (no cookies), así que `*` en el origin es seguro.
 */
const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          {
            key: "Access-Control-Allow-Methods",
            value: "GET, POST, PATCH, PUT, DELETE, OPTIONS",
          },
          {
            key: "Access-Control-Allow-Headers",
            value: "Content-Type, Authorization",
          },
          { key: "Access-Control-Max-Age", value: "86400" },
        ],
      },
    ];
  },
};

export default nextConfig;
