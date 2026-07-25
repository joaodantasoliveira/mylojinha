"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  orderStatusUpdateSchema,
  type OrderStatusUpdateInput,
} from "@/lib/validations/order";
import { updateOrderStatus } from "@/server/orders/update-order-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";

type OrderStatus =
  | "awaiting_payment"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "charged_back";

const STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: "awaiting_payment", label: "Aguardando pagamento" },
  { value: "paid", label: "Pago" },
  { value: "processing", label: "Em separação" },
  { value: "shipped", label: "Enviado" },
  { value: "delivered", label: "Entregue" },
  { value: "cancelled", label: "Cancelado" },
  { value: "charged_back", label: "Estornado" },
];

interface OrderStatusFormProps {
  orderId: string;
  currentStatus: OrderStatus;
  currentTrackingCode: string | null;
}

export function OrderStatusForm({
  orderId,
  currentStatus,
  currentTrackingCode,
}: OrderStatusFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const { register, handleSubmit, getValues } = useForm<OrderStatusUpdateInput>({
    resolver: zodResolver(orderStatusUpdateSchema),
    defaultValues: {
      status: currentStatus,
      trackingCode: currentTrackingCode ?? "",
    },
  });

  async function submitUpdate(data: OrderStatusUpdateInput) {
    setIsSubmitting(true);
    try {
      await updateOrderStatus(orderId, data);
      toast.success("Status do pedido atualizado com sucesso");
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Não foi possível atualizar o status. Verifique sua conexão e tente novamente.";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
      setConfirmOpen(false);
    }
  }

  function onSubmit(data: OrderStatusUpdateInput) {
    if (data.status === "cancelled") {
      setConfirmOpen(true);
      return;
    }
    submitUpdate(data);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="status">Status do pedido</Label>
          <select
            id="status"
            {...register("status")}
            className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-[14px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="trackingCode">Código de rastreio (opcional)</Label>
          <Input id="trackingCode" {...register("trackingCode")} />
        </div>
      </div>

      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={isSubmitting}
          className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
        >
          Atualizar status
        </Button>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancelar pedido?</DialogTitle>
            <DialogDescription>
              O status do pedido será alterado para &apos;Cancelado&apos;. Esta ação deve ser
              usada apenas em casos excepcionais.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline">Cancelar</Button>} />
            <Button
              type="button"
              variant="destructive"
              disabled={isSubmitting}
              onClick={() => submitUpdate(getValues())}
            >
              Cancelar pedido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
}
