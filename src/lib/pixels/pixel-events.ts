/**
 * Standard pixel event dispatchers (PIXEL-02). Pure functions, safe to call
 * from any client component — each guards on `typeof window !== "undefined"`
 * and on the relevant global actually existing (i.e. the corresponding
 * pixel script from pixel-scripts.tsx was mounted because its ID is
 * configured in store_settings). Never throws when a given vendor isn't
 * configured; simply no-ops for that vendor while still firing for the
 * others.
 *
 * Each function fires the event to all three vendors together, mapping to
 * each platform's own standard event naming (GA4's snake_case names differ
 * from Meta/TikTok's PascalCase names for the same conceptual event).
 */

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    gtag?: (...args: unknown[]) => void;
    ttq?: { track?: (...args: unknown[]) => void };
  }
}

function toBRL(cents: number): number {
  return cents / 100;
}

export function trackPageView(): void {
  if (typeof window === "undefined") return;
  window.fbq?.("track", "PageView");
  window.gtag?.("event", "page_view");
  window.ttq?.track?.("PageView");
}

export function trackViewContent(input: { id: string; title: string; priceCents: number }): void {
  if (typeof window === "undefined") return;
  const value = toBRL(input.priceCents);
  window.fbq?.("track", "ViewContent", {
    content_ids: [input.id],
    content_name: input.title,
    value,
    currency: "BRL",
  });
  window.gtag?.("event", "view_item", {
    value,
    currency: "BRL",
    items: [{ item_id: input.id, item_name: input.title }],
  });
  window.ttq?.track?.("ViewContent", {
    content_id: input.id,
    content_name: input.title,
    value,
    currency: "BRL",
  });
}

export function trackAddToCart(input: {
  id: string;
  title: string;
  priceCents: number;
  quantity: number;
}): void {
  if (typeof window === "undefined") return;
  const value = toBRL(input.priceCents) * input.quantity;
  window.fbq?.("track", "AddToCart", {
    content_ids: [input.id],
    content_name: input.title,
    value,
    currency: "BRL",
  });
  window.gtag?.("event", "add_to_cart", {
    value,
    currency: "BRL",
    items: [{ item_id: input.id, item_name: input.title, quantity: input.quantity }],
  });
  window.ttq?.track?.("AddToCart", {
    content_id: input.id,
    content_name: input.title,
    value,
    currency: "BRL",
  });
}

export function trackInitiateCheckout(input: { valueCents: number; itemCount: number }): void {
  if (typeof window === "undefined") return;
  const value = toBRL(input.valueCents);
  window.fbq?.("track", "InitiateCheckout", {
    value,
    currency: "BRL",
    num_items: input.itemCount,
  });
  window.gtag?.("event", "begin_checkout", { value, currency: "BRL" });
  window.ttq?.track?.("InitiateCheckout", { value, currency: "BRL" });
}

export function trackPurchase(input: { orderId: string; valueCents: number }): void {
  if (typeof window === "undefined") return;
  const value = toBRL(input.valueCents);
  window.fbq?.("track", "Purchase", {
    value,
    currency: "BRL",
    content_ids: [input.orderId],
  });
  window.gtag?.("event", "purchase", {
    transaction_id: input.orderId,
    value,
    currency: "BRL",
  });
  window.ttq?.track?.("CompletePayment", { value, currency: "BRL" });
}
