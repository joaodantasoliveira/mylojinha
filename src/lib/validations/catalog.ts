import { z } from "zod";

/**
 * Shared category/collection validation schemas — used both by the admin
 * forms (client-side, via react-hook-form's zodResolver) and by the
 * catalog Server Actions (server-side, re-validated per threat model
 * T-02-12/T-02-13: never trust client-side zod alone).
 */
export const categorySchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  parentId: z.string().optional().nullable(),
});

export type CategoryInput = z.infer<typeof categorySchema>;

export const collectionSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  description: z.string().optional().nullable(),
  productIds: z.array(z.string()),
});

export type CollectionInput = z.infer<typeof collectionSchema>;
