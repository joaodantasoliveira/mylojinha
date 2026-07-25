import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/db/prisma", () => ({
  prisma: {
    $transaction: vi.fn(),
    payment: { create: vi.fn() },
  },
}));

vi.mock("@/server/payments/provider-factory", () => ({
  getPaymentProvider: vi.fn(),
}));

vi.mock("@/server/coupons/validate-coupon", () => ({
  validateCoupon: vi.fn(),
}));

vi.mock("@/server/storefront/shipping-cost", () => ({
  calculateShippingCost: vi.fn(),
}));

import { prisma } from "@/server/db/prisma";
import { getPaymentProvider } from "@/server/payments/provider-factory";
import { validateCoupon } from "@/server/coupons/validate-coupon";
import { calculateShippingCost } from "@/server/storefront/shipping-cost";
import { createOrder, type CreateOrderInput } from "./create-order";

const transactionMock = prisma.$transaction as unknown as ReturnType<typeof vi.fn>;
const paymentCreateMock = prisma.payment.create as unknown as ReturnType<typeof vi.fn>;
const getPaymentProviderMock = getPaymentProvider as unknown as ReturnType<typeof vi.fn>;
const validateCouponMock = validateCoupon as unknown as ReturnType<typeof vi.fn>;
const calculateShippingCostMock = calculateShippingCost as unknown as ReturnType<typeof vi.fn>;

function buildVariant(overrides: Record<string, unknown> = {}) {
  return {
    id: "var_1",
    productId: "prod_1",
    size: "M",
    color: "Azul",
    sku: "SKU1",
    priceCents: 5000,
    stock: 10,
    lowStockThreshold: 5,
    product: { id: "prod_1", title: "Camiseta", basePriceCents: 4000 },
    ...overrides,
  };
}

function buildMockTx() {
  return {
    productVariant: {
      findMany: vi.fn(),
      updateMany: vi.fn(),
    },
    customer: {
      upsert: vi.fn().mockResolvedValue({ id: "cust_1" }),
    },
    order: {
      create: vi.fn().mockImplementation(async (args: { data: Record<string, unknown> }) => ({
        id: "order_1",
        orderNumber: 1001,
        ...args.data,
      })),
    },
    coupon: {
      update: vi.fn().mockResolvedValue({}),
    },
  };
}

function buildMockProvider(overrides: Record<string, unknown> = {}) {
  return {
    name: "mock",
    createPixCharge: vi.fn().mockResolvedValue({
      providerPaymentId: "mock_pix_1",
      qrCodeBase64: "base64data",
      qrCodeCopyPaste: "00020126...MOCK",
      expiresAt: new Date("2026-07-25T13:00:00Z"),
      status: "pending",
      raw: { mock: true },
    }),
    createCardCharge: vi.fn().mockResolvedValue({
      providerPaymentId: "mock_card_approved_1",
      status: "approved",
      installments: 1,
      raw: { mock: true },
    }),
    getPaymentStatus: vi.fn(),
    getInstallmentOptions: vi.fn(),
    verifyAndParseWebhook: vi.fn(),
    ...overrides,
  };
}

function baseInput(overrides: Partial<CreateOrderInput> = {}): CreateOrderInput {
  return {
    items: [{ variantId: "var_1", quantity: 2 }],
    customer: { name: "Fulano de Tal", email: "fulano@example.com", phone: "11999999999" },
    shippingAddress: {
      cep: "01000-000",
      street: "Rua A",
      number: "100",
      neighborhood: "Centro",
      city: "São Paulo",
      state: "SP",
    },
    shippingRuleId: "rule_1",
    paymentMethod: "pix",
    ...overrides,
  };
}

let mockTx: ReturnType<typeof buildMockTx>;

beforeEach(() => {
  transactionMock.mockReset();
  paymentCreateMock.mockReset().mockResolvedValue({});
  getPaymentProviderMock.mockReset();
  validateCouponMock.mockReset();
  calculateShippingCostMock.mockReset().mockResolvedValue({
    ruleId: "rule_1",
    label: "Padrão",
    priceCents: 1000,
    estimatedDays: 5,
    freeShippingThresholdCents: null,
  });

  mockTx = buildMockTx();
  transactionMock.mockImplementation(async (callback: (tx: unknown) => unknown) => callback(mockTx));

  getPaymentProviderMock.mockReturnValue(buildMockProvider());
});

describe("createOrder", () => {
  it("Test 1: single item, sufficient stock", async () => {
    mockTx.productVariant.findMany.mockResolvedValue([buildVariant()]);
    mockTx.productVariant.updateMany.mockResolvedValue({ count: 1 });

    const result = await createOrder(baseInput());

    expect(mockTx.productVariant.updateMany).toHaveBeenCalledWith({
      where: { id: "var_1", stock: { gte: 2 } },
      data: { stock: { decrement: 2 } },
    });

    const orderCreateArgs = mockTx.order.create.mock.calls[0][0];
    expect(orderCreateArgs.data.subtotalCents).toBe(10000); // 5000 * 2, from live variant price, never client-submitted

    expect(result).toMatchObject({ ok: true, orderId: "order_1" });
  });

  it("Test 2: single item, insufficient stock -> stock_conflict, order.create never called", async () => {
    mockTx.productVariant.findMany.mockResolvedValue([buildVariant({ stock: 1 })]);
    mockTx.productVariant.updateMany.mockResolvedValue({ count: 0 });

    const result = await createOrder(baseInput());

    expect(result).toMatchObject({ ok: false, error: "stock_conflict" });
    if (!result.ok && result.error === "stock_conflict") {
      expect(result.details.length).toBeGreaterThan(0);
    }
    expect(mockTx.order.create).not.toHaveBeenCalled();
  });

  it("Test 3: two items, second has insufficient stock -> all-or-nothing, single transaction", async () => {
    mockTx.productVariant.findMany.mockResolvedValue([
      buildVariant({ id: "var_1", stock: 10 }),
      buildVariant({ id: "var_2", stock: 1, sku: "SKU2" }),
    ]);
    mockTx.productVariant.updateMany
      .mockResolvedValueOnce({ count: 1 }) // item 1 succeeds
      .mockResolvedValueOnce({ count: 0 }); // item 2 fails

    const result = await createOrder(
      baseInput({
        items: [
          { variantId: "var_1", quantity: 1 },
          { variantId: "var_2", quantity: 5 },
        ],
      }),
    );

    expect(result).toMatchObject({ ok: false, error: "stock_conflict" });
    expect(mockTx.productVariant.updateMany).toHaveBeenCalledTimes(2);
    expect(mockTx.order.create).not.toHaveBeenCalled();
    // Single-transaction atomicity: prisma.$transaction invoked exactly once, not once per item
    expect(transactionMock).toHaveBeenCalledTimes(1);
  });

  it("Test 4: valid coupon code applies discount and sets couponId", async () => {
    mockTx.productVariant.findMany.mockResolvedValue([buildVariant()]);
    mockTx.productVariant.updateMany.mockResolvedValue({ count: 1 });
    validateCouponMock.mockResolvedValue({
      ok: true,
      discountCents: 1000,
      freeShipping: false,
      coupon: { id: "coupon_1", code: "PROMO10", type: "percent" },
    });

    await createOrder(baseInput({ couponCode: "PROMO10" }));

    const orderCreateArgs = mockTx.order.create.mock.calls[0][0];
    expect(orderCreateArgs.data.discountCents).toBe(1000);
    expect(orderCreateArgs.data.couponId).toBe("coupon_1");
  });

  it("Test 5: invalid coupon code aborts the whole transaction, no order created", async () => {
    mockTx.productVariant.findMany.mockResolvedValue([buildVariant()]);
    mockTx.productVariant.updateMany.mockResolvedValue({ count: 1 });
    validateCouponMock.mockResolvedValue({ ok: false, reason: "expired" });

    const result = await createOrder(baseInput({ couponCode: "EXPIRED10" }));

    expect(result).toEqual({ ok: false, error: "coupon_invalid", reason: "expired" });
    expect(mockTx.order.create).not.toHaveBeenCalled();
  });

  it("Test 6: after commit, createPixCharge called once, Payment created with real provider.name, full charge as rawPayload", async () => {
    mockTx.productVariant.findMany.mockResolvedValue([buildVariant()]);
    mockTx.productVariant.updateMany.mockResolvedValue({ count: 1 });
    const provider = buildMockProvider();
    getPaymentProviderMock.mockReturnValue(provider);

    const result = await createOrder(baseInput());

    expect(result.ok).toBe(true);
    expect(provider.createPixCharge).toHaveBeenCalledTimes(1);
    const pixCallArgs = provider.createPixCharge.mock.calls[0][0];
    // subtotal 5000*2 - discount 0 + shipping 1000 = 11000
    expect(pixCallArgs.amountCents).toBe(11000);
    expect(paymentCreateMock).toHaveBeenCalledTimes(1);
    const paymentArgs = paymentCreateMock.mock.calls[0][0];
    expect(paymentArgs.data.status).toBe("pending");
    expect(paymentArgs.data.provider).toBe("mock");
    expect(paymentArgs.data.method).toBe("pix");
    expect(paymentArgs.data.rawPayload.qrCodeCopyPaste).toBeDefined();
    expect(paymentArgs.data.rawPayload.expiresAt).toBeDefined();

    // Confirm the source never hardcodes the literal provider name "mock"
    const filePath = fileURLToPath(new URL("./create-order.ts", import.meta.url));
    const source = readFileSync(filePath, "utf-8");
    expect(/provider:\s*"mock"/i.test(source)).toBe(false);
  });

  it("Test 7: credit_card payment method calls createCardCharge with installments passed through", async () => {
    mockTx.productVariant.findMany.mockResolvedValue([buildVariant()]);
    mockTx.productVariant.updateMany.mockResolvedValue({ count: 1 });
    const provider = buildMockProvider();
    getPaymentProviderMock.mockReturnValue(provider);

    await createOrder(baseInput({ paymentMethod: "credit_card", installments: 3, cardToken: "mock_tok_valid" }));

    expect(provider.createPixCharge).not.toHaveBeenCalled();
    expect(provider.createCardCharge).toHaveBeenCalledTimes(1);
    const cardArgs = provider.createCardCharge.mock.calls[0][0];
    expect(cardArgs.installments).toBe(3);
  });

  it("Test 8 (revision fix): declined card is persisted with status rejected, never pending", async () => {
    mockTx.productVariant.findMany.mockResolvedValue([buildVariant()]);
    mockTx.productVariant.updateMany.mockResolvedValue({ count: 1 });
    const provider = buildMockProvider({
      createCardCharge: vi.fn().mockResolvedValue({
        providerPaymentId: "mock_card_rejected_1",
        status: "rejected",
        installments: 1,
        raw: {},
      }),
    });
    getPaymentProviderMock.mockReturnValue(provider);

    await createOrder(baseInput({ paymentMethod: "credit_card", cardToken: "mock_tok_decline" }));

    const paymentArgs = paymentCreateMock.mock.calls[0][0];
    expect(paymentArgs.data.status).toBe("rejected");
  });

  it("Test 9 (revision fix): approved card is persisted with status approved, never a hardcoded value", async () => {
    mockTx.productVariant.findMany.mockResolvedValue([buildVariant()]);
    mockTx.productVariant.updateMany.mockResolvedValue({ count: 1 });
    const provider = buildMockProvider({
      createCardCharge: vi.fn().mockResolvedValue({
        providerPaymentId: "mock_card_approved_1",
        status: "approved",
        installments: 1,
        raw: {},
      }),
    });
    getPaymentProviderMock.mockReturnValue(provider);

    await createOrder(baseInput({ paymentMethod: "credit_card", cardToken: "mock_tok_valid" }));

    const paymentArgs = paymentCreateMock.mock.calls[0][0];
    expect(paymentArgs.data.status).toBe("approved");
  });
});
