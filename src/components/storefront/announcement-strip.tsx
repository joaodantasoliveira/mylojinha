import { getContrastTextColor } from "@/lib/color-contrast";
import { formatMoneyBRL } from "@/lib/format";
import { AnnouncementStripClient } from "@/components/storefront/announcement-strip-client";

export function AnnouncementStrip({
  ctaColor,
  freeShippingThresholdCents,
}: {
  ctaColor: string;
  freeShippingThresholdCents: number | null;
}) {
  const slots: string[] = [];

  if (freeShippingThresholdCents !== null) {
    slots.push(`Frete grátis acima de ${formatMoneyBRL(freeShippingThresholdCents)}`);
  }
  slots.push("Troca fácil em até 30 dias");
  slots.push("Pagamento seguro via Pix ou cartão");

  const textColor = getContrastTextColor(ctaColor);

  return (
    <div className="w-full" style={{ backgroundColor: "var(--color-cta)" }}>
      <AnnouncementStripClient slots={slots} textColor={textColor} />
    </div>
  );
}
