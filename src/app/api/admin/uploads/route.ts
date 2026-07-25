import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/server/auth/session";
import { createPresignedUpload } from "@/server/storage/presign-upload";
import { z } from "zod";

const bodySchema = z.object({
  folder: z.enum(["products", "banners", "theme"]),
  contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
});

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Requisição inválida" }, { status: 400 });
  }
  const result = await createPresignedUpload(parsed.data);
  return NextResponse.json(result);
}
