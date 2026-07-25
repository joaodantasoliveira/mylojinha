import { getThemeSettings } from "@/server/theme/update-theme";
import { ThemeForm } from "@/components/admin/theme-form";

export default async function ThemePage() {
  const theme = await getThemeSettings();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[24px] leading-[1.2] font-semibold">Tema</h1>
        <p className="text-[14px] text-muted-foreground">
          Configure as cores, fonte, logo e favicon da loja. As alterações refletem na loja sem
          precisar de um novo deploy.
        </p>
      </div>

      <ThemeForm initialValues={theme} />
    </div>
  );
}
