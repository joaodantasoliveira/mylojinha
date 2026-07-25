import "server-only";
import { headers } from "next/headers";
import { auth } from "@/server/auth/auth";

/**
 * Server-only helper: returns the current Better Auth session for the
 * incoming request, or null if unauthenticated. Used as the authoritative
 * (DB-backed) session check in protected layouts — middleware only does a
 * cheap cookie-presence check, this does the real validation.
 */
export async function getAdminSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session;
}
