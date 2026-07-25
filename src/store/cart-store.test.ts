import { describe, it, expect, beforeEach } from "vitest";
import { useCartStore, cartSubtotalCents, cartItemCount, type CartItem } from "./cart-store";

function makeItem(overrides: Partial<Omit<CartItem, "quantity">> & { quantity?: number } = {}) {
  return {
    id: "variant-1",
    productId: "product-1",
    slug: "produto-1",
    title: "Produto 1",
    variantLabel: "M / Branco",
    imageUrl: null,
    unitPriceCents: 5000,
    maxStock: 10,
    ...overrides,
  };
}

describe("cart-store", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [], isDrawerOpen: false });
  });

  it("addItem with a new variant id appends a cart item with quantity 1 (or the passed quantity)", () => {
    useCartStore.getState().addItem(makeItem());
    expect(useCartStore.getState().items).toHaveLength(1);
    expect(useCartStore.getState().items[0]?.quantity).toBe(1);

    useCartStore.setState({ items: [] });
    useCartStore.getState().addItem(makeItem({ id: "variant-2", quantity: 3 }));
    expect(useCartStore.getState().items[0]?.quantity).toBe(3);
  });

  it("addItem called again with the same variant id increments quantity instead of duplicating, clamped to maxStock", () => {
    useCartStore.getState().addItem(makeItem({ maxStock: 5 }));
    useCartStore.getState().addItem(makeItem({ maxStock: 5 }));
    expect(useCartStore.getState().items).toHaveLength(1);
    expect(useCartStore.getState().items[0]?.quantity).toBe(2);

    useCartStore.getState().addItem(makeItem({ maxStock: 5, quantity: 10 }));
    expect(useCartStore.getState().items).toHaveLength(1);
    expect(useCartStore.getState().items[0]?.quantity).toBe(5);
  });

  it("updateQuantity(id, 0) removes the item (same effect as removeItem)", () => {
    useCartStore.getState().addItem(makeItem());
    expect(useCartStore.getState().items).toHaveLength(1);
    useCartStore.getState().updateQuantity("variant-1", 0);
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("subtotalCents selector sums unitPriceCents * quantity across all items", () => {
    useCartStore.getState().addItem(makeItem({ id: "variant-1", unitPriceCents: 5000, quantity: 2 }));
    useCartStore.getState().addItem(makeItem({ id: "variant-2", unitPriceCents: 3000, quantity: 1 }));
    const total = cartSubtotalCents(useCartStore.getState().items);
    expect(total).toBe(5000 * 2 + 3000 * 1);
  });

  it("itemCount selector sums quantity across all items (not line-item count)", () => {
    useCartStore.getState().addItem(makeItem({ id: "variant-1", quantity: 2 }));
    useCartStore.getState().addItem(makeItem({ id: "variant-2", quantity: 3 }));
    const count = cartItemCount(useCartStore.getState().items);
    expect(count).toBe(5);
  });
});
