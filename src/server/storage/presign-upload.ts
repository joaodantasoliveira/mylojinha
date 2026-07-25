import "server-only";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2Client, R2_BUCKET, R2_PUBLIC_URL_BASE } from "./r2-client";
import { randomUUID } from "crypto";

const ALLOWED_CONTENT_TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function createPresignedUpload(input: {
  folder: "products" | "banners" | "theme";
  contentType: string;
}) {
  if (!ALLOWED_CONTENT_TYPES.includes(input.contentType)) {
    throw new Error(`Tipo de arquivo não permitido: ${input.contentType}`);
  }
  const extension = input.contentType.split("/")[1];
  const key = `${input.folder}/${randomUUID()}.${extension}`;
  const command = new PutObjectCommand({
    Bucket: R2_BUCKET,
    Key: key,
    ContentType: input.contentType,
  });
  const uploadUrl = await getSignedUrl(r2Client, command, { expiresIn: 300 });
  const publicUrl = `${R2_PUBLIC_URL_BASE}/${key}`;
  return { uploadUrl, publicUrl, key };
}
