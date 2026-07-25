import { notFound } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import { ShippingRuleForm } from "@/components/admin/shipping-rule-form";

export default async function EditarRegraFretePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const rule = await prisma.shippingRule.findUnique({ where: { id } });

  if (!rule) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
        Editar regra de frete
      </h1>
      <ShippingRuleForm mode="edit" rule={rule} />
    </div>
  );
}
