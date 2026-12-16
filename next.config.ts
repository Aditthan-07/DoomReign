import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Imperative Three.js / React Three Fiber canvas lifecycle prefers single-mount in dev
  reactStrictMode: false,
  // Disable Next.js DevTools floating (N) badge in bottom-left corner
  devIndicators: false,
};

export default nextConfig;
