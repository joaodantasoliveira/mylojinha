import { ShieldCheck } from "lucide-react";

export function PaymentTrustLine() {
  return (
    <div className="flex items-center gap-1.5 text-[13px] leading-[1.3] font-semibold text-muted-foreground">
      <ShieldCheck className="size-4" />
      <span>Pagamento seguro</span>
    </div>
  );
}
