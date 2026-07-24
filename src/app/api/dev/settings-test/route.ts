import { NextResponse } from "next/server";
import { getStoreSettings } from "@/server/settings/get-settings";
import { updateStoreSettings } from "@/server/settings/update-settings";

// DEV-ONLY verification route for the Phase 1 store_settings cache mechanism.
// Exists only so /gsd plans can prove getStoreSettings()/revalidateTag work
// before the real admin theme editor (Phase 2) exists. Remove or replace once
// Phase 2 ships its own settings Server Action call sites.

export async function GET() {
  const settings = await getStoreSettings();
  return NextResponse.json(settings);
}

export async function POST(request: Request) {
  const body = (await request.json()) as Record<string, unknown>;
  await updateStoreSettings(body as Record<string, import("@prisma/client").Prisma.InputJsonValue>);
  return NextResponse.json({ ok: true });
}
