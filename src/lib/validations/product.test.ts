import { describe, expect, it } from "vitest";
import { productSchema } from "./product";

describe("productSchema", () => {
  it("throws when title is empty", () => {
    expect(() =>
      productSchema.parse({
        title: "",
        basePriceCents: 1000,
        status: "draft",
      }),
    ).toThrow();
  });

  it("throws when basePriceCents is not a positive int", () => {
    expect(() =>
      productSchema.parse({
        title: "Camiseta",
        basePriceCents: -100,
        status: "draft",
      }),
    ).toThrow();
  });

  it("throws when compareAtPriceCents is not greater than basePriceCents", () => {
    expect(() =>
      productSchema.parse({
        title: "Camiseta",
        basePriceCents: 1000,
        compareAtPriceCents: 500,
        status: "active",
      }),
    ).toThrow();
  });

  it("passes with valid input including all fields", () => {
    expect(() =>
      productSchema.parse({
        title: "Camiseta",
        description: "Uma camiseta legal",
        basePriceCents: 1000,
        compareAtPriceCents: 1500,
        sku: "CAM-001",
        status: "active",
        categoryIds: ["cat_1"],
      }),
    ).not.toThrow();
  });
});
