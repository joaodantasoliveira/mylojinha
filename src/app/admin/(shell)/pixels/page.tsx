import { getPixelSettings } from "@/server/settings/update-pixels";
import { PixelForm } from "@/components/admin/pixel-form";

export default async function PixelsPage() {
  const initialValues = await getPixelSettings();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
          Pixels / Rastreamento
        </h1>
        <p className="mt-2 text-[14px] text-[var(--muted-foreground)]">
          Configure os IDs de rastreamento do Meta Pixel, Google Analytics 4 e TikTok Pixel. As
          alterações valem imediatamente, sem necessidade de deploy.
        </p>
      </div>

      <PixelForm initialValues={initialValues} />
    </div>
  );
}
