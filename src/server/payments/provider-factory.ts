import "server-only";

import { MockAdapter } from "./mock-adapter";
import type { PaymentProvider } from "./payment-provider";

/**
 * Returns the active PaymentProvider adapter, chosen via the
 * PAYMENT_PROVIDER env var. Only this function may construct a concrete
 * adapter class — checkout code must always go through getPaymentProvider(),
 * never import a concrete adapter class directly.
 */
export function getPaymentProvider(): PaymentProvider {
  switch (process.env.PAYMENT_PROVIDER) {
    // Add real adapters here later, e.g. case 'mercadopago': return new MercadoPagoAdapter();
    default:
      return new MockAdapter();
  }
}
