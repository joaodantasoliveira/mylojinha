"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/server/db/prisma";
import { getAdminSession } from "@/server/auth/session";
import {
  shippingRuleSchema,
  type ShippingRuleInput,
} from "@/lib/validations/shipping";

export async function createShippingRule(input: ShippingRuleInput) {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  const data = shippingRuleSchema.parse(input);

  const rule = await prisma.shippingRule.create({
    data: {
      label: data.label,
      cepRangeStart: data.cepRangeStart,
      cepRangeEnd: data.cepRangeEnd,
      priceCents: data.priceCents,
      estimatedDays: data.estimatedDays ?? null,
      freeShippingThresholdCents: data.freeShippingThresholdCents ?? null,
      isActive: data.isActive,
    },
  });

  revalidatePath("/admin/frete");

  return rule;
}

export async function updateShippingRule(id: string, input: ShippingRuleInput) {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  const data = shippingRuleSchema.parse(input);

  const rule = await prisma.shippingRule.update({
    where: { id },
    data: {
      label: data.label,
      cepRangeStart: data.cepRangeStart,
      cepRangeEnd: data.cepRangeEnd,
      priceCents: data.priceCents,
      estimatedDays: data.estimatedDays ?? null,
      freeShippingThresholdCents: data.freeShippingThresholdCents ?? null,
      isActive: data.isActive,
    },
  });

  revalidatePath("/admin/frete");

  return rule;
}

export async function deleteShippingRule(id: string) {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  await prisma.shippingRule.delete({ where: { id } });

  revalidatePath("/admin/frete");
}
