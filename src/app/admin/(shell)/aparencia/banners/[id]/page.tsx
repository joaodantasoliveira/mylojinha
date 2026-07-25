import { notFound } from "next/navigation";
import { getBanners } from "@/server/theme/banners";
import { BannerForm } from "@/components/admin/banner-form";

export default async function EditarBannerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const banners = await getBanners();
  const banner = banners.find((b) => b.id === id);

  if (!banner) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
          Editar banner
        </h1>
      </div>

      <BannerForm mode="edit" banner={banner} />
    </div>
  );
}
