import type { NextConfig } from "next";

function r2RemotePatterns() {
  const raw = process.env.R2_PUBLIC_URL;
  if (!raw) return [];
  try {
    const url = new URL(raw);
    return [{ protocol: url.protocol.replace(":", "") as "http" | "https", hostname: url.hostname }];
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: r2RemotePatterns(),
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
