/**
 * Simulates gateway-hosted tokenization — real card data is transformed
 * into a token here and the raw card number never crosses into a Server
 * Action or the network in this mock; a real adapter mounts the gateway's
 * actual secure-fields SDK at this exact boundary (PITFALLS.md Pitfall 5).
 *
 * Deliberately client-safe (no "server-only"): a real gateway's client-side
 * tokenization SDK would run in the browser too, producing a token that is
 * the only thing ever sent to the server. `pagamento-form.tsx` calls this
 * function directly, in-browser, before the card token is stashed in
 * checkout-store and eventually sent to `submitOrderAction`.
 *
 * Test-decline convention: any card number ending in "0002" simulates a
 * gateway-declined card — the returned token embeds the substring
 * "decline" so `MockAdapter.createCardCharge` (plan 04-01) resolves with a
 * synchronously-rejected charge, letting the whole decline UI path
 * (revisao-form.tsx) be exercised end-to-end without a real gateway.
 */
export function mockTokenizeCard(cardNumber: string, cvv: string, expiry: string): string {
  const digits = cardNumber.replace(/\D/g, "");
  const last4 = digits.slice(-4) || "0000";
  const isDeclineTestCard = digits.endsWith("0002");

  // cvv/expiry are accepted to mirror a real tokenization SDK's signature
  // (a real gateway validates them client-side before minting a token) but
  // are never embedded in the mock token itself.
  void cvv;
  void expiry;

  return isDeclineTestCard ? `mock_tok_decline_${last4}` : `mock_tok_${last4}`;
}
