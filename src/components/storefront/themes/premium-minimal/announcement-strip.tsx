import { getThemeSettings } from "@/server/theme/update-theme";
import { getContrastTextColor } from "@/lib/color-contrast";
import { AnnouncementStripClient } from "./announcement-strip-client";
import type { ThemeAnnouncementStripProps } from "../types";

export async function AnnouncementStrip({ slots }: ThemeAnnouncementStripProps) {
  const { ctaColor } = await getThemeSettings();
  const textColor = getContrastTextColor(ctaColor);

  return (
    <div className="w-full" style={{ backgroundColor: "var(--color-cta)" }}>
      <AnnouncementStripClient slots={slots} textColor={textColor} />
    </div>
  );
}
