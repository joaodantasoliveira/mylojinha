"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { type PixelSettingsInput } from "@/lib/validations/pixels";
import { updatePixelSettings } from "@/server/settings/update-pixels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface PixelFormProps {
  initialValues: PixelSettingsInput;
}

export function PixelForm({ initialValues }: PixelFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit } = useForm<PixelSettingsInput>({
    defaultValues: {
      metaPixelId: initialValues.metaPixelId ?? "",
      ga4Id: initialValues.ga4Id ?? "",
      tiktokPixelId: initialValues.tiktokPixelId ?? "",
    },
  });

  async function onSubmit(data: PixelSettingsInput) {
    setIsSubmitting(true);
    try {
      await updatePixelSettings(data);
      toast.success("Configuração de pixels salva com sucesso");
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Não foi possível salvar a configuração de pixels. Verifique sua conexão e tente novamente.";
      toast.error(message, {
        action: {
          label: "Tentar novamente",
          onClick: () => handleSubmit(onSubmit)(),
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex max-w-xl flex-col gap-6">
      <div className="grid grid-cols-1 gap-6">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="metaPixelId">Meta Pixel ID</Label>
          <Input id="metaPixelId" placeholder="ex: 1234567890123456" {...register("metaPixelId")} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="ga4Id">GA4 Measurement ID</Label>
          <Input id="ga4Id" placeholder="ex: G-XXXXXXXXXX" {...register("ga4Id")} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="tiktokPixelId">TikTok Pixel ID</Label>
          <Input id="tiktokPixelId" placeholder="ex: CXXXXXXXXXXXXXXXXXXX" {...register("tiktokPixelId")} />
        </div>
      </div>

      <div className="flex items-center justify-end border-t border-[var(--border)] pt-4">
        <Button
          type="submit"
          disabled={isSubmitting}
          className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
        >
          Salvar configuração de pixels
        </Button>
      </div>
    </form>
  );
}
