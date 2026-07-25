import { ShippingRuleForm } from "@/components/admin/shipping-rule-form";

export default function NovaRegraFretePage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
        Nova regra de frete
      </h1>
      <ShippingRuleForm mode="create" />
    </div>
  );
}
