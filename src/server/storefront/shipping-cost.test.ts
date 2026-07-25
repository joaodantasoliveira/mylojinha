import { beforeEach, describe, expect, it, vi } from "vitest";
import { calculateShippingCost } from "./shipping-cost";
import { prisma } from "@/server/db/prisma";

vi.mock("@/server/db/prisma", () => ({
  prisma: {
    shippingRule: {
      findMany: vi.fn(),
    },
  },
}));

const findManyMock = prisma.shippingRule.findMany as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
  findManyMock.mockReset();
});

describe("calculateShippingCost", () => {
  it("returns the matching active rule's shipping data for a CEP within its range", async () => {
    findManyMock.mockResolvedValue([
      {
        id: "rule_1",
        label: "Sudeste",
        cepRangeStart: "01000000",
        cepRangeEnd: "09999999",
        priceCents: 1500,
        estimatedDays: 5,
        freeShippingThresholdCents: 20000,
        isActive: true,
      },
    ]);

    const result = await calculateShippingCost("05000-000");

    expect(result).toEqual({
      ruleId: "rule_1",
      label: "Sudeste",
      priceCents: 1500,
      estimatedDays: 5,
      freeShippingThresholdCents: 20000,
    });
  });

  it("returns null when the CEP falls outside every active rule's range", async () => {
    findManyMock.mockResolvedValue([
      {
        id: "rule_1",
        label: "Sudeste",
        cepRangeStart: "01000000",
        cepRangeEnd: "09999999",
        priceCents: 1500,
        estimatedDays: 5,
        freeShippingThresholdCents: null,
        isActive: true,
      },
    ]);

    const result = await calculateShippingCost("90000-000");

    expect(result).toBeNull();
  });

  it("only considers active rules — a matching inactive rule is ignored (findMany already filters isActive: true)", async () => {
    // Simulates the query's where: { isActive: true } clause by only
    // returning the active rule even though an inactive one would also match.
    findManyMock.mockResolvedValue([
      {
        id: "rule_active",
        label: "Sudeste (ativa)",
        cepRangeStart: "01000000",
        cepRangeEnd: "09999999",
        priceCents: 1500,
        estimatedDays: 5,
        freeShippingThresholdCents: null,
        isActive: true,
      },
    ]);

    const result = await calculateShippingCost("05000-000");

    expect(result?.ruleId).toBe("rule_active");
    expect(findManyMock).toHaveBeenCalledWith({ where: { isActive: true } });
  });

  it("returns null for a malformed CEP (not 8 digits after stripping non-digits)", async () => {
    findManyMock.mockResolvedValue([]);

    const result = await calculateShippingCost("123");

    expect(result).toBeNull();
    expect(findManyMock).not.toHaveBeenCalled();
  });
});
