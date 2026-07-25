import { describe, expect, it } from "vitest";
import { couponSchema } from "./coupon";

describe("couponSchema", () => {
  it("throws when percent value is out of range (150)", () => {
    expect(() =>
      couponSchema.parse({
        code: "PROMO10",
        type: "percent",
        value: 150,
        isActive: true,
      }),
    ).toThrow();
  });

  it("throws when fixed value is negative", () => {
    expect(() =>
      couponSchema.parse({
        code: "PROMO10",
        type: "fixed",
        value: -500,
        isActive: true,
      }),
    ).toThrow();
  });

  it("passes when free_shipping value is 0", () => {
    expect(() =>
      couponSchema.parse({
        code: "PROMO10",
        type: "free_shipping",
        value: 0,
        isActive: true,
      }),
    ).not.toThrow();
  });
});
