import { redirect } from "next/navigation";
import { getAdminSession } from "@/server/auth/session";
import { Sidebar } from "@/components/admin/sidebar";
import { Topbar } from "@/components/admin/topbar";
import { Toaster } from "@/components/ui/sonner";

export default async function AdminShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Authoritative, DB-backed session check (defense-in-depth alongside the
  // Edge middleware's cheap cookie-presence check — see PITFALLS.md: admin
  // routes must never rely on a client-only check).
  const session = await getAdminSession();

  if (!session) {
    redirect("/admin/login");
  }

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Sidebar />
      <div className="flex min-h-screen flex-col pl-[240px]">
        <Topbar title="Painel" adminEmail={session.user.email} />
        <main className="flex-1 p-6">{children}</main>
      </div>
      <Toaster />
    </div>
  );
}
