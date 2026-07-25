import { getHomeLayout } from "@/server/theme/home-layout";
import { HomeLayoutEditor } from "@/components/admin/home-layout-editor";

export default async function HomeLayoutPage() {
  const sections = await getHomeLayout();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
          Layout da home
        </h1>
        <p className="text-[14px] text-muted-foreground">
          Componha a página inicial da loja adicionando, removendo e reordenando seções. As
          alterações refletem na loja sem precisar de um novo deploy.
        </p>
      </div>

      <HomeLayoutEditor sections={sections} />
    </div>
  );
}
