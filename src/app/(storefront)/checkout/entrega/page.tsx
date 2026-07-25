import { EntregaForm } from "@/components/checkout/entrega-form";

/**
 * Step 2 — Entrega (CHK-02, SHIP-02). Thin Server Component wrapper; the
 * checkout chrome (header/step-progress/footer) is applied by the parent
 * checkout/layout.tsx.
 */
export default function EntregaPage() {
  return <EntregaForm />;
}
