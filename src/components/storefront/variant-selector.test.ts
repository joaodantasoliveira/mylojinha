import { describe, it, expect } from "vitest";
import { resolveVariant, type SelectableVariant } from "./variant-selector";

const variants: SelectableVariant[] = [
  { id: "v-p-branco", size: "P", color: "Branco", stock: 3, lowStockThreshold: 5 },
  { id: "v-m-branco", size: "M", color: "Branco", stock: 8, lowStockThreshold: 5 },
  { id: "v-g-branco", size: "G", color: "Branco", stock: 0, lowStockThreshold: 5 },
  { id: "v-m-preto", size: "M", color: "Preto", stock: 4, lowStockThreshold: 5 },
];

describe("resolveVariant", () => {
  it("returns the matching variant when size+color resolve to exactly one variant with stock > 0", () => {
    const result = resolveVariant(variants, "M", "Branco");
    expect(result?.id).toBe("v-m-branco");
    expect(result?.stock).toBeGreaterThan(0);
  });

  it("returns the matching variant even when stock === 0, so the caller can render it as disabled/Esgotado", () => {
    const result = resolveVariant(variants, "G", "Branco");
    expect(result?.id).toBe("v-g-branco");
    expect(result?.stock).toBe(0);
  });

  it("returns null when the combination doesn't fully resolve to a single variant (e.g. size selected, color not yet)", () => {
    const result = resolveVariant(variants, "M", null);
    expect(result).toBeNull();
  });
});
