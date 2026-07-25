import "server-only";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import { ObrigadoStatus } from "@/components/checkout/obrigado-status";

/**
 * Thank-you page (CHK-05). Server Component — fetches order + most recent
 * payment directly via Prisma so the initial paint (including the correct
 * heading variant) is DB-sourced and survives a full page reload, never
 * relying on client-only state. The step progress indicator is hidden here
 * by step-progress.tsx's own `/obrigado/` pathname check.
 */
export default async function ObrigadoPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { payments: { orderBy: { createdAt: "desc" }, take: 1 } },
  });

  if (!order) {
    notFound();
  }

  const payment = order.payments[0] ?? null;
  const rawPayload = (payment?.rawPayload as Record<string, unknown> | null) ?? null;
  const pixCharge =
    payment?.method === "pix" && rawPayload && typeof rawPayload.qrCodeBase64 === "string"
      ? {
          qrCodeBase64: rawPayload.qrCodeBase64 as string,
          qrCodeCopyPaste: rawPayload.qrCodeCopyPaste as string,
          expiresAt: rawPayload.expiresAt as string,
        }
      : null;

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-6 px-4 py-8 text-center md:px-6">
      <ObrigadoStatus
        orderId={order.id}
        orderNumber={order.orderNumber}
        method={payment?.method ?? "pix"}
        initialOrderStatus={order.status}
        initialPaymentStatus={payment?.status ?? "pending"}
        initialPixCharge={pixCharge}
        totalCents={order.totalCents}
      />
      <Link
        href="/"
        className="text-[13px] font-semibold leading-[1.3] text-muted-foreground hover:text-foreground"
      >
        Voltar para a loja
      </Link>
    </div>
  );
}
