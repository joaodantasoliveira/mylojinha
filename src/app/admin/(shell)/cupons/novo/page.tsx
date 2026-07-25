import { CouponForm } from "@/components/admin/coupon-form";

export default function NovoCupomPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
        Novo cupom
      </h1>
      <CouponForm mode="create" />
    </div>
  );
}
