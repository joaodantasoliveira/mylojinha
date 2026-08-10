import { formatMoneyBRL } from "@/lib/format";

/**
 * Pure extraction of the real, non-fabricated announcement/trust copy pool
 * (free-shipping threshold + 2 generic reassurance lines), previously
 * inlined in announcement-strip.tsx. Reused by all 5 theme presets'
 * differently-styled AnnouncementStrip components. Copy is locked per the
 * UI-SPEC's Copywriting Contract — do not vary the strings per preset.
 */
export function buildAnnouncementSlots(freeShippingThresholdCents: number | null): string[] {
  const slots: string[] = [];
  if (freeShippingThresholdCents !== null) {
    slots.push(`Frete grátis acima de ${formatMoneyBRL(freeShippingThresholdCents)}`);
  }
  slots.push("Troca fácil em até 30 dias");
  slots.push("Pagamento seguro via Pix ou cartão");
  return slots;
}
