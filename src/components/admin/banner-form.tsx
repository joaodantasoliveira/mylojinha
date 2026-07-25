"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CalendarIcon } from "lucide-react";
import { bannerSchema, type BannerInput } from "@/lib/validations/banner";
import { createBanner, updateBanner, deleteBanner } from "@/server/theme/banners";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";

interface BannerFormProps {
  mode: "create" | "edit";
  banner?: BannerInput;
  nextSortOrder?: number;
}

async function uploadBannerImage(file: File): Promise<string> {
  const contentType = file.type;
  const response = await fetch("/api/admin/uploads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ folder: "banners", contentType }),
  });
  if (!response.ok) {
    throw new Error("Não foi possível gerar a URL de upload.");
  }
  const { uploadUrl, publicUrl } = (await response.json()) as {
    uploadUrl: string;
    publicUrl: string;
  };
  const putResponse = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: file,
  });
  if (!putResponse.ok) {
    throw new Error("Não foi possível enviar o arquivo.");
  }
  return publicUrl;
}

export function BannerForm({ mode, banner, nextSortOrder = 0 }: BannerFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<BannerInput>({
    resolver: zodResolver(bannerSchema),
    defaultValues: {
      id: banner?.id ?? crypto.randomUUID(),
      imageUrl: banner?.imageUrl ?? "",
      text: banner?.text ?? "",
      link: banner?.link ?? "",
      startsAt: banner?.startsAt ?? null,
      endsAt: banner?.endsAt ?? null,
      sortOrder: banner?.sortOrder ?? nextSortOrder,
    },
  });

  const imageUrl = watch("imageUrl");

  async function onSubmit(data: BannerInput) {
    setIsSubmitting(true);
    try {
      if (mode === "create") {
        await createBanner(data);
        toast.success("Banner salvo com sucesso");
        router.push("/admin/aparencia/banners");
      } else if (banner) {
        await updateBanner(banner.id, data);
        toast.success("Banner salvo com sucesso");
        router.push("/admin/aparencia/banners");
      }
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Não foi possível salvar o banner. Verifique sua conexão e tente novamente.";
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

  async function handleDelete() {
    if (!banner) return;
    setIsDeleting(true);
    try {
      await deleteBanner(banner.id);
      toast.success("Banner excluído com sucesso");
      router.push("/admin/aparencia/banners");
      router.refresh();
    } catch {
      toast.error("Não foi possível excluir o banner. Verifique sua conexão e tente novamente.");
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
    }
  }

  async function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const publicUrl = await uploadBannerImage(file);
      setValue("imageUrl", publicUrl, { shouldDirty: true, shouldValidate: true });
    } catch {
      toast.error("Não foi possível enviar a imagem. Verifique sua conexão e tente novamente.");
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label htmlFor="image">Imagem</Label>
          {imageUrl && (
            <Image
              src={imageUrl}
              alt="Banner atual"
              width={320}
              height={120}
              className="h-[120px] w-full max-w-[320px] rounded-md border border-[var(--border)] object-cover"
              unoptimized
            />
          )}
          <input
            id="image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleImageChange}
            disabled={isUploading}
            className="text-[14px]"
          />
          {isUploading && (
            <span className="text-[12px] text-muted-foreground">Enviando imagem...</span>
          )}
          {errors.imageUrl && (
            <span className="text-[12px] text-destructive">{errors.imageUrl.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="text">Texto (opcional)</Label>
          <Input id="text" {...register("text")} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="link">Link (opcional)</Label>
          <Input id="link" placeholder="https://" {...register("link")} />
          {errors.link && (
            <span className="text-[12px] text-destructive">{errors.link.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Início do agendamento (opcional)</Label>
          <Controller
            control={control}
            name="startsAt"
            render={({ field }) => (
              <Popover>
                <PopoverTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      className="justify-start text-left font-normal"
                    >
                      <CalendarIcon className="mr-2 size-4" />
                      {field.value ? new Date(field.value).toLocaleDateString("pt-BR") : "Selecionar data"}
                    </Button>
                  }
                />
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={field.value ? new Date(field.value) : undefined}
                    onSelect={(date) => field.onChange(date ?? null)}
                  />
                </PopoverContent>
              </Popover>
            )}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Fim do agendamento (opcional)</Label>
          <Controller
            control={control}
            name="endsAt"
            render={({ field }) => (
              <Popover>
                <PopoverTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      className="justify-start text-left font-normal"
                    >
                      <CalendarIcon className="mr-2 size-4" />
                      {field.value ? new Date(field.value).toLocaleDateString("pt-BR") : "Selecionar data"}
                    </Button>
                  }
                />
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={field.value ? new Date(field.value) : undefined}
                    onSelect={(date) => field.onChange(date ?? null)}
                  />
                </PopoverContent>
              </Popover>
            )}
          />
          {errors.endsAt && (
            <span className="text-[12px] text-destructive">{errors.endsAt.message}</span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border)] pt-4">
        <div>
          {mode === "edit" && banner && (
            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
              <Button
                type="button"
                variant="destructive"
                onClick={() => setDeleteDialogOpen(true)}
              >
                Excluir banner
              </Button>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Excluir banner?</DialogTitle>
                  <DialogDescription>
                    O banner deixará de ser exibido imediatamente.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <DialogClose render={<Button type="button" variant="outline">Cancelar</Button>} />
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={isDeleting}
                    onClick={handleDelete}
                  >
                    Excluir banner
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            render={<Link href="/admin/aparencia/banners">Cancelar</Link>}
          />
          <Button
            type="submit"
            disabled={isSubmitting || isUploading}
            className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
          >
            Publicar banner
          </Button>
        </div>
      </div>
    </form>
  );
}
