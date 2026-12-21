import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  // hide the floating "N" dev badge (it covered the sidebar)
  devIndicators: false,
};

export default nextConfig;
