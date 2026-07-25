"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/server/db/prisma";
import { getAdminSession } from "@/server/auth/session";
import { couponSchema, type CouponInput } from "@/lib/validations/coupon";

export async function createCoupon(input: CouponInput) {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  const data = couponSchema.parse(input);

  const existing = await prisma.coupon.findUnique({ where: { code: data.code } });
  if (existing) {
    throw new Error("Já existe um cupom com este código");
  }

  const coupon = await prisma.coupon.create({
    data: {
      code: data.code,
      type: data.type,
      value: data.value,
      minOrderCents: data.minOrderCents ?? null,
      maxUses: data.maxUses ?? null,
      startsAt: data.startsAt ?? null,
      expiresAt: data.expiresAt ?? null,
      isActive: data.isActive,
    },
  });

  revalidatePath("/admin/cupons");

  return coupon;
}

export async function updateCoupon(id: string, input: CouponInput) {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  const data = couponSchema.parse(input);

  const existing = await prisma.coupon.findUnique({ where: { code: data.code } });
  if (existing && existing.id !== id) {
    throw new Error("Já existe um cupom com este código");
  }

  const coupon = await prisma.coupon.update({
    where: { id },
    data: {
      code: data.code,
      type: data.type,
      value: data.value,
      minOrderCents: data.minOrderCents ?? null,
      maxUses: data.maxUses ?? null,
      startsAt: data.startsAt ?? null,
      expiresAt: data.expiresAt ?? null,
      isActive: data.isActive,
    },
  });

  revalidatePath("/admin/cupons");

  return coupon;
}

export async function deleteCoupon(id: string) {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  // onDelete: SetNull on Order.couponId — orders that already used this
  // coupon keep their discountCents/history, they just lose the FK link.
  await prisma.coupon.delete({ where: { id } });

  revalidatePath("/admin/cupons");
}
