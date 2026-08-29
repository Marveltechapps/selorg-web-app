import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next's dev server 403s requests for /_next/* assets whose Origin isn't
  // localhost or explicitly allowlisted here — without this, opening the app
  // via the LAN IP (e.g. from a phone on the same network) loads the HTML but
  // every JS chunk 403s, so the page renders but no button/handler works.
  allowedDevOrigins: ["192.168.0.7", "192.168.1.5"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.pexels.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
