import { describe, expect, it } from "vitest";
import { shippingRuleSchema } from "./shipping";

describe("shippingRuleSchema", () => {
  it("throws when cepRangeStart is greater than cepRangeEnd", () => {
    expect(() =>
      shippingRuleSchema.parse({
        label: "Sudeste",
        cepRangeStart: "01000000",
        cepRangeEnd: "00000000",
        priceCents: 1500,
        isActive: true,
      }),
    ).toThrow();
  });

  it("passes with a valid CEP range", () => {
    expect(() =>
      shippingRuleSchema.parse({
        label: "Sudeste",
        cepRangeStart: "00000000",
        cepRangeEnd: "01000000",
        priceCents: 1500,
        isActive: true,
      }),
    ).not.toThrow();
  });
});
