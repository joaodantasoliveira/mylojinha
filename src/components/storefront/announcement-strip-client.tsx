"use client";

import { useEffect, useState } from "react";

export function AnnouncementStripClient({
  slots,
  textColor,
}: {
  slots: string[];
  textColor: string;
}) {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (slots.length <= 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slots.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [slots.length]);

  return (
    <div
      role="region"
      aria-label="Avisos da loja"
      className="flex h-10 w-full items-center justify-center px-4"
      style={{ color: textColor }}
    >
      <p className="text-[13px] leading-[1.3] font-semibold">{slots[currentIndex]}</p>
    </div>
  );
}
