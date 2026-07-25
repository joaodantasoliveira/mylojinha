import { notFound } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import { CouponForm } from "@/components/admin/coupon-form";

export default async function EditarCupomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const coupon = await prisma.coupon.findUnique({ where: { id } });

  if (!coupon) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
        Editar cupom
      </h1>
      <CouponForm mode="edit" coupon={coupon} />
    </div>
  );
}
