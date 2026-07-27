import { describe, expect, it } from "vitest";
import { getContrastTextColor } from "./color-contrast";

describe("getContrastTextColor", () => {
  it("returns white text for a mid-lightness orange (L ~ 0.36)", () => {
    expect(getContrastTextColor("#f97316")).toBe("#ffffff");
  });

  it("returns dark text for a very pale yellow (L well above 0.5)", () => {
    expect(getContrastTextColor("#fef3c7")).toBe("#18181b");
  });

  it("returns white text for black and dark text for white", () => {
    expect(getContrastTextColor("#000000")).toBe("#ffffff");
    expect(getContrastTextColor("#ffffff")).toBe("#18181b");
  });
});
