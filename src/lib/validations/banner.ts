import { z } from "zod";

/**
 * Shared banner validation schema — used both by the admin form
 * (client-side, via react-hook-form's zodResolver) and by the banner
 * Server Actions (server-side, re-validated per the same "never trust
 * client-side zod alone" principle established for coupons — threat T-02-22
 * specifically requires the `link` field to be validated as a URL string
 * server-side, preventing `javascript:` URI injection into a future
 * storefront `<a href>`).
 *
 * Banners are NOT their own Prisma model — they live as an array of these
 * objects inside a single `store_settings` row (key `home.banners`), per
 * ARCHITECTURE.md's key-value design. `id` is therefore a client-generated
 * `crypto.randomUUID()` string identifying an array item, not a DB primary
 * key.
 */
export const bannerSchema = z
  .object({
    id: z.string().min(1),
    imageUrl: z.string().min(1, "Imagem é obrigatória").url("Imagem inválida"),
    text: z.string().optional(),
    link: z.union([z.literal(""), z.string().url("Link inválido")]).optional(),
    startsAt: z.date().optional().nullable(),
    endsAt: z.date().optional().nullable(),
    sortOrder: z.number().int(),
  })
  .refine((data) => !data.startsAt || !data.endsAt || data.endsAt > data.startsAt, {
    message: "Data de término deve ser posterior à data de início",
    path: ["endsAt"],
  });

export type BannerInput = z.infer<typeof bannerSchema>;
