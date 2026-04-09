import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { hostname: 'img.con-cafe.jp' },
    ],
  },
};

export default nextConfig;
