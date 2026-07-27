/**
 * Computes a WCAG relative-luminance-based contrast text color for an
 * arbitrary hex background color. Used by the Announcement Strip so an
 * admin-configured `--color-cta` of any lightness always renders legible
 * text, without any additional schema field or external dependency.
 *
 * Threshold: relative luminance L > 0.5 -> dark text, else light text.
 */
export function getContrastTextColor(hex: string): "#18181b" | "#ffffff" {
  const normalized = hex.replace("#", "");
  const r = parseInt(normalized.substring(0, 2), 16) / 255;
  const g = parseInt(normalized.substring(2, 4), 16) / 255;
  const b = parseInt(normalized.substring(4, 6), 16) / 255;
  const linearize = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const L = 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
  return L > 0.5 ? "#18181b" : "#ffffff";
}
