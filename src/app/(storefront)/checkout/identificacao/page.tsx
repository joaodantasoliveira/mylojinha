import { IdentificacaoForm } from "@/components/checkout/identificacao-form";

/**
 * Step 1 — Identificação (CHK-01). Thin Server Component wrapper; the
 * checkout chrome (header/step-progress/footer) is applied by the parent
 * checkout/layout.tsx.
 */
export default function IdentificacaoPage() {
  return <IdentificacaoForm />;
}
