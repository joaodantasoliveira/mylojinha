import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { validateCoupon } from "./validate-coupon";
import { prisma } from "@/server/db/prisma";

vi.mock("@/server/db/prisma", () => ({
  prisma: {
    coupon: {
      findUnique: vi.fn(),
    },
  },
}));

const findUniqueMock = prisma.coupon.findUnique as unknown as ReturnType<typeof vi.fn>;

const NOW = new Date("2026-07-25T12:00:00Z");
const PAST = new Date("2020-01-01T00:00:00Z");
const FUTURE = new Date("2030-01-01T00:00:00Z");

function baseCoupon(overrides: Record<string, unknown> = {}) {
  return {
    id: "coupon_1",
    code: "PROMO10",
    type: "percent",
    value: 10,
    minOrderCents: null,
    maxUses: null,
    usedCount: 0,
    startsAt: null,
    expiresAt: null,
    isActive: true,
    ...overrides,
  };
}

beforeEach(() => {
  findUniqueMock.mockReset();
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("validateCoupon", () => {
  it("Test 1: active percent coupon computes a percentage discount", async () => {
    findUniqueMock.mockResolvedValue(baseCoupon({ type: "percent", value: 10 }));

    const result = await validateCoupon("PROMO10", 10000);

    expect(result).toMatchObject({ ok: true, discountCents: 1000 });
  });

  it("Test 2: fixed coupon discount is clamped so it never exceeds the subtotal", async () => {
    findUniqueMock.mockResolvedValue(baseCoupon({ type: "fixed", value: 500 }));
    let result = await validateCoupon("FIXED5", 10000);
    expect(result).toMatchObject({ ok: true, discountCents: 500 });

    findUniqueMock.mockResolvedValue(baseCoupon({ type: "fixed", value: 99999 }));
    result = await validateCoupon("FIXED5", 1000);
    expect(result).toMatchObject({ ok: true, discountCents: 1000 });
  });

  it("Test 3: free_shipping coupon returns zero discount and freeShipping true", async () => {
    findUniqueMock.mockResolvedValue(baseCoupon({ type: "free_shipping", value: 0 }));

    const result = await validateCoupon("FRETEGRATIS", 10000);

    expect(result).toMatchObject({ ok: true, discountCents: 0, freeShipping: true });
  });

  it("Test 4: coupon not found", async () => {
    findUniqueMock.mockResolvedValue(null);

    const result = await validateCoupon("NAOEXISTE", 10000);

    expect(result).toEqual({ ok: false, reason: "not_found" });
  });

  it("Test 5: inactive coupon", async () => {
    findUniqueMock.mockResolvedValue(baseCoupon({ isActive: false }));

    const result = await validateCoupon("PROMO10", 10000);

    expect(result).toEqual({ ok: false, reason: "inactive" });
  });

  it("Test 6: expired coupon", async () => {
    findUniqueMock.mockResolvedValue(baseCoupon({ expiresAt: PAST }));

    const result = await validateCoupon("PROMO10", 10000);

    expect(result).toEqual({ ok: false, reason: "expired" });
  });

  it("Test 7: coupon not yet started", async () => {
    findUniqueMock.mockResolvedValue(baseCoupon({ startsAt: FUTURE }));

    const result = await validateCoupon("PROMO10", 10000);

    expect(result).toEqual({ ok: false, reason: "not_started" });
  });

  it("Test 8: subtotal below minimum order", async () => {
    findUniqueMock.mockResolvedValue(baseCoupon({ minOrderCents: 5000 }));

    const result = await validateCoupon("PROMO10", 3000);

    expect(result).toEqual({ ok: false, reason: "below_minimum", minOrderCents: 5000 });
  });

  it("Test 9: max uses reached", async () => {
    findUniqueMock.mockResolvedValue(baseCoupon({ maxUses: 1, usedCount: 1 }));

    const result = await validateCoupon("PROMO10", 10000);

    expect(result).toEqual({ ok: false, reason: "max_uses_reached" });
  });
});
