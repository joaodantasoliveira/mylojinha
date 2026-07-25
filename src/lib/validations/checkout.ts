import { z } from "zod";

/**
 * Checkout wizard step schemas — shared by react-hook-form's zodResolver
 * (client-side, steps 1-2 of the checkout wizard) per plan 04-04. Error
 * copy matches 04-UI-SPEC.md's Step 1/Step 2 copywriting contract exactly
 * ("{Campo} é obrigatório." / "E-mail inválido." / "Telefone inválido.").
 */
export const identificationSchema = z.object({
  name: z.string().min(1, "Nome completo é obrigatório"),
  email: z.string().email("E-mail inválido"),
  phone: z.string().min(8, "Telefone inválido"),
});

export type IdentificationInput = z.infer<typeof identificationSchema>;

export const addressSchema = z.object({
  cep: z.string().regex(/^\d{5}-?\d{3}$/, "CEP inválido"),
  street: z.string().min(1, "Rua é obrigatória"),
  number: z.string().min(1, "Número é obrigatório"),
  complement: z.string().optional(),
  neighborhood: z.string().min(1, "Bairro é obrigatório"),
  city: z.string().min(1, "Cidade é obrigatória"),
  state: z.string().length(2, "Estado inválido"),
});

export type AddressInput = z.infer<typeof addressSchema>;
