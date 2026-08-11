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
    remotePatterns: [
      ...r2RemotePatterns(),
      // Phase 1 seed data uses placehold.co placeholder images until real
      // product photos are uploaded via the admin's R2 upload flow.
      { protocol: "https", hostname: "placehold.co" },
    ],
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
