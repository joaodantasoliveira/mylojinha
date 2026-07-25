import { z } from "zod";

/**
 * The four home-page section types the composer can add — labels are
 * mapped to Portuguese in the UI (Grade de produtos / Carrossel / Destaque
 * / Prova social). `config` is intentionally a loosely-typed record: exact
 * per-type consumption (e.g. which collection a "destaque" section points
 * to) is defined by Phase 3's storefront rendering, not this admin plan.
 */
export const HOME_SECTION_TYPES = ["grid", "carousel", "destaque", "prova_social"] as const;

export type HomeSectionType = (typeof HOME_SECTION_TYPES)[number];

export const homeSectionSchema = z.object({
  id: z.string().min(1),
  type: z.enum(HOME_SECTION_TYPES, { message: "Tipo de seção inválido" }),
  sortOrder: z.number().int(),
  config: z.record(z.string(), z.unknown()),
});

export type HomeSectionInput = z.infer<typeof homeSectionSchema>;

export const homeLayoutSchema = z.array(homeSectionSchema);
