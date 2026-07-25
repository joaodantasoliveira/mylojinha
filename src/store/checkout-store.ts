import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/**
 * Checkout wizard client state — customer identification, delivery address,
 * calculated shipping, applied coupon, and chosen payment method, all
 * captured across steps 1-4 (plans 04-04/04-05) before order creation.
 *
 * Deliberately persisted to `sessionStorage`, not `localStorage` like
 * `cart-store.ts` — this store accumulates guest PII (name/email/phone/
 * address), so it should clear when the tab closes rather than lingering
 * indefinitely, reducing exposure window (threat T-04-10, accepted with
 * this mitigation).
 */
export interface CheckoutCustomer {
  name: string;
  email: string;
  phone: string;
}

export interface CheckoutAddress {
  cep: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
}

export interface CheckoutShipping {
  ruleId: string;
  label: string;
  priceCents: number;
  estimatedDays: number | null;
}

export interface CheckoutCoupon {
  code: string;
  discountCents: number;
  freeShipping: boolean;
}

export type CheckoutPaymentMethod = "pix" | "credit_card";

interface CheckoutState {
  customer: CheckoutCustomer | null;
  address: CheckoutAddress | null;
  shipping: CheckoutShipping | null;
  coupon: CheckoutCoupon | null;
  paymentMethod: CheckoutPaymentMethod | null;
  installments: number;
  /** Tokenized card credential (never the raw card number/CVV — see
   * src/lib/mock-tokenize.ts) captured on the pagamento step's submit for
   * card payments, consumed once by revisao-form.tsx's submit and cleared
   * on any retry that needs a fresh token. Additive field introduced in
   * plan 04-05 — plan 04-04's store shape is otherwise unchanged. */
  cardToken: string | null;
  orderId: string | null;
  setCustomer: (c: CheckoutCustomer) => void;
  setAddress: (a: CheckoutAddress) => void;
  setShipping: (s: CheckoutShipping) => void;
  setCoupon: (c: CheckoutCoupon | null) => void;
  setPaymentMethod: (m: CheckoutPaymentMethod) => void;
  setInstallments: (n: number) => void;
  setCardToken: (t: string | null) => void;
  setOrderId: (id: string) => void;
  reset: () => void;
}

const initialState = {
  customer: null,
  address: null,
  shipping: null,
  coupon: null,
  paymentMethod: null,
  installments: 1,
  cardToken: null,
  orderId: null,
} satisfies Partial<CheckoutState>;

export const useCheckoutStore = create<CheckoutState>()(
  persist(
    (set) => ({
      ...initialState,
      setCustomer: (customer) => set({ customer }),
      setAddress: (address) => set({ address }),
      setShipping: (shipping) => set({ shipping }),
      setCoupon: (coupon) => set({ coupon }),
      setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
      setInstallments: (installments) => set({ installments }),
      setCardToken: (cardToken) => set({ cardToken }),
      setOrderId: (orderId) => set({ orderId }),
      reset: () => set({ ...initialState }),
    }),
    {
      name: "minha-loja-checkout",
      storage: createJSONStorage(() => sessionStorage),
    },
  ),
);
