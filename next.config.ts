import type { NextConfig } from "next";

const allowedDevOrigins = (process.env.NEXT_ALLOWED_DEV_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  // Next's dev server 403s requests for /_next/* assets whose Origin isn't
  // localhost or explicitly allowlisted here — without this, opening the app
  // via the LAN IP (e.g. from a phone on the same network) loads the HTML but
  // every JS chunk 403s, so the page renders but no button/handler works.
  // Set NEXT_ALLOWED_DEV_ORIGINS=http://192.168.x.x:3000 in .env.local for LAN testing.
  ...(allowedDevOrigins.length > 0 ? { allowedDevOrigins } : {}),
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.pexels.com",
        pathname: "/**",
      },
      // selorg-service serves all real product/category/banner images from
      // S3 buckets and CloudFront distributions it manages — wildcarded
      // since admins can add new buckets/distributions without a redeploy.
      {
        protocol: "https",
        hostname: "*.amazonaws.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "*.cloudfront.net",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "**.cloudfront.net",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
