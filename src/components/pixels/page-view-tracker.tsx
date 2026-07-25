"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { trackPageView } from "@/lib/pixels/pixel-events";

/**
 * Mounted once in the storefront layout — fires PageView on the initial
 * load and on every subsequent client-side route change under (storefront),
 * covering the home/PDP/cart routes and all four checkout steps plus the
 * thank-you page. Renders nothing.
 */
export function PageViewTracker() {
  const pathname = usePathname();

  useEffect(() => {
    trackPageView();
  }, [pathname]);

  return null;
}
