import { getBanners } from "@/server/theme/banners";
import { BannerForm } from "@/components/admin/banner-form";

export default async function NovoBannerPage() {
  const banners = await getBanners();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
          Novo banner
        </h1>
      </div>

      <BannerForm mode="create" nextSortOrder={banners.length} />
    </div>
  );
}
