import "server-only";

/**
 * Looks up address fields for a Brazilian CEP via ViaCEP (free, unauthenticated
 * public API — https://viacep.com.br/ws/{cep}/json/). Called from a Server
 * Action (never directly from the client) to avoid CORS/rate-limit issues per
 * STACK.md, and to keep the outbound call server-side.
 *
 * Per PITFALLS.md Pitfall 8, ViaCEP has no SLA and documented outage history —
 * this function must NEVER throw or hang the caller. Every failure path
 * (malformed CEP, timeout, network error, non-200, or ViaCEP's own
 * `{ erro: true }` "not found" response) resolves to `null` so the checkout
 * UI can always fall back to manual address entry instead of blocking.
 */
export async function lookupCep(
  cep: string,
): Promise<{ street: string; neighborhood: string; city: string; state: string } | null> {
  const digits = cep.replace(/\D/g, "");
  if (digits.length !== 8) {
    return null;
  }

  try {
    const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`, {
      signal: AbortSignal.timeout(3000),
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();

    if (!data || data.erro) {
      return null;
    }

    return {
      street: data.logradouro ?? "",
      neighborhood: data.bairro ?? "",
      city: data.localidade ?? "",
      state: data.uf ?? "",
    };
  } catch {
    return null;
  }
}
