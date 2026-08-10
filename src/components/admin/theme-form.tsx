"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import Image from "next/image";
import { themeSchema, THEME_FONT_OPTIONS, type ThemeInput } from "@/lib/validations/theme";
import { THEME_PRESET_OPTIONS, type ThemePreset } from "@/lib/theme-preset";
import { updateTheme } from "@/server/theme/update-theme";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemePreview } from "@/components/admin/theme-preview";

interface ThemeFormProps {
  initialValues: ThemeInput;
}

const FONT_LABELS: Record<(typeof THEME_FONT_OPTIONS)[number], string> = {
  geist: "Geist",
  inter: "Inter",
  roboto: "Roboto",
};

const PRESET_LABELS: Record<
  ThemePreset,
  { name: string; description: string; dominant: string; secondary: string }
> = {
  "premium-minimal": {
    name: "Premium Minimal+",
    description: "Editorial, minimalista, tipografia serifada — o visual atual da loja",
    dominant: "#ffffff",
    secondary: "#f4f4f5",
  },
  "boutique-confianca": {
    name: "Boutique Confiança",
    description: "Loja completa, menu com categorias, selo de confiança logo no topo",
    dominant: "#fafafa",
    secondary: "#151a34",
  },
  "editorial-luxo": {
    name: "Editorial de Luxo",
    description: "Silencioso, sofisticado, fotografia em destaque, sem selos",
    dominant: "#f7f5f2",
    secondary: "#eee9e0",
  },
  "loja-completa": {
    name: "Loja Completa",
    description: "Denso, com sidebar de categorias, estilo grande varejista",
    dominant: "#f0f1f3",
    secondary: "#ffffff",
  },
  "streetwear-bold": {
    name: "Streetwear Bold",
    description: "Enérgico, tipografia grande, tema escuro",
    dominant: "#0a0a0a",
    secondary: "#141414",
  },
};

async function uploadThemeAsset(file: File): Promise<string> {
  const contentType = file.type;
  const response = await fetch("/api/admin/uploads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ folder: "theme", contentType }),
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

export function ThemeForm({ initialValues }: ThemeFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingFavicon, setIsUploadingFavicon] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ThemeInput>({
    // zod's `.default()` on `preset` (added for theme.preset, Phase 3.2) makes zodResolver's
    // inferred input type diverge from ThemeInput's required-output shape — a known
    // react-hook-form/zod type-level quirk (issue only, not a runtime behavior change), safe
    // to bridge with an explicit cast since parse always yields a required `preset`.
    resolver: zodResolver(themeSchema) as Resolver<ThemeInput>,
    defaultValues: initialValues,
  });

  const primaryColor = watch("primaryColor");
  const secondaryColor = watch("secondaryColor");
  const ctaColor = watch("ctaColor");
  const fontFamily = watch("fontFamily");
  const logoUrl = watch("logoUrl");
  const faviconUrl = watch("faviconUrl");
  const preset = watch("preset");

  async function onSubmit(data: ThemeInput) {
    setIsSubmitting(true);
    try {
      await updateTheme(data);
      toast.success("Tema salvo com sucesso — as alterações já estão no ar.");
      router.refresh();
    } catch {
      toast.error("Não foi possível salvar o tema. Verifique sua conexão e tente novamente.", {
        action: {
          label: "Tentar novamente",
          onClick: () => handleSubmit(onSubmit)(),
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleLogoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setIsUploadingLogo(true);
    try {
      const publicUrl = await uploadThemeAsset(file);
      setValue("logoUrl", publicUrl, { shouldDirty: true });
    } catch {
      toast.error("Não foi possível enviar a logo. Verifique sua conexão e tente novamente.");
    } finally {
      setIsUploadingLogo(false);
      event.target.value = "";
    }
  }

  async function handleFaviconChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setIsUploadingFavicon(true);
    try {
      const publicUrl = await uploadThemeAsset(file);
      setValue("faviconUrl", publicUrl, { shouldDirty: true });
    } catch {
      toast.error("Não foi possível enviar o favicon. Verifique sua conexão e tente novamente.");
    } finally {
      setIsUploadingFavicon(false);
      event.target.value = "";
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="primaryColor">Cor primária</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Selecionar cor primária"
                value={primaryColor || "#111827"}
                onChange={(event) =>
                  setValue("primaryColor", event.target.value, { shouldDirty: true })
                }
                className="h-8 w-10 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
              />
              <Input id="primaryColor" {...register("primaryColor")} />
            </div>
            {errors.primaryColor && (
              <span className="text-[12px] text-destructive">{errors.primaryColor.message}</span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="secondaryColor">Cor secundária</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Selecionar cor secundária"
                value={secondaryColor || "#6b7280"}
                onChange={(event) =>
                  setValue("secondaryColor", event.target.value, { shouldDirty: true })
                }
                className="h-8 w-10 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
              />
              <Input id="secondaryColor" {...register("secondaryColor")} />
            </div>
            {errors.secondaryColor && (
              <span className="text-[12px] text-destructive">
                {errors.secondaryColor.message}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ctaColor">Cor de destaque (CTA)</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Selecionar cor de destaque"
                value={ctaColor || "#f97316"}
                onChange={(event) =>
                  setValue("ctaColor", event.target.value, { shouldDirty: true })
                }
                className="h-8 w-10 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
              />
              <Input id="ctaColor" {...register("ctaColor")} />
            </div>
            {errors.ctaColor && (
              <span className="text-[12px] text-destructive">{errors.ctaColor.message}</span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fontFamily">Fonte</Label>
            <select
              id="fontFamily"
              {...register("fontFamily")}
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-[14px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {THEME_FONT_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {FONT_LABELS[option]}
                </option>
              ))}
            </select>
            {errors.fontFamily && (
              <span className="text-[12px] text-destructive">{errors.fontFamily.message}</span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label>Tema visual</Label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {THEME_PRESET_OPTIONS.map((option) => {
              const meta = PRESET_LABELS[option];
              const isSelected = preset === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setValue("preset", option, { shouldDirty: true })}
                  aria-pressed={isSelected}
                  className={`flex flex-col gap-2 rounded-lg border p-3 text-left ${
                    isSelected ? "border-[#2563eb] ring-1 ring-[#2563eb]" : "border-input"
                  }`}
                >
                  <div className="flex gap-1">
                    <span
                      className="h-5 w-5 rounded-full border border-input"
                      style={{ backgroundColor: meta.dominant }}
                    />
                    <span
                      className="h-5 w-5 rounded-full border border-input"
                      style={{ backgroundColor: meta.secondary }}
                    />
                    <span
                      className="h-5 w-5 rounded-full border border-input"
                      style={{ backgroundColor: ctaColor || "#f97316" }}
                    />
                  </div>
                  <span className="text-[14px] font-semibold text-foreground">{meta.name}</span>
                  <span className="text-[12px] text-muted-foreground">{meta.description}</span>
                </button>
              );
            })}
          </div>
          {errors.preset && (
            <span className="text-[12px] text-destructive">{errors.preset.message}</span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="logo">Logo</Label>
            {logoUrl && (
              <Image
                src={logoUrl}
                alt="Logo atual"
                width={64}
                height={64}
                className="h-16 w-16 rounded-md border border-[var(--border)] object-contain"
                unoptimized
              />
            )}
            <input
              id="logo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleLogoChange}
              disabled={isUploadingLogo}
              className="text-[14px]"
            />
            {isUploadingLogo && (
              <span className="text-[12px] text-muted-foreground">Enviando logo...</span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="favicon">Favicon</Label>
            {faviconUrl && (
              <Image
                src={faviconUrl}
                alt="Favicon atual"
                width={32}
                height={32}
                className="h-8 w-8 rounded-md border border-[var(--border)] object-contain"
                unoptimized
              />
            )}
            <input
              id="favicon"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFaviconChange}
              disabled={isUploadingFavicon}
              className="text-[14px]"
            />
            {isUploadingFavicon && (
              <span className="text-[12px] text-muted-foreground">Enviando favicon...</span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-[var(--border)] pt-4">
          <Button
            type="submit"
            disabled={isSubmitting || isUploadingLogo || isUploadingFavicon}
            className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
          >
            Salvar tema
          </Button>
        </div>
      </form>

      <ThemePreview
        primaryColor={primaryColor || "#111827"}
        secondaryColor={secondaryColor || "#6b7280"}
        ctaColor={ctaColor || "#f97316"}
        fontFamily={fontFamily}
        logoUrl={logoUrl}
      />
    </div>
  );
}
