// Unprotected sibling of the (shell) route group — no session check, no
// sidebar/topbar. Keeps /admin/login reachable even when unauthenticated.
export default function AdminLoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
