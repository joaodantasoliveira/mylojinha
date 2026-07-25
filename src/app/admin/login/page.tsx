"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    await authClient.signIn.email(
      { email, password },
      {
        onSuccess: () => {
          router.push("/admin");
        },
        onError: () => {
          setError(
            "Não foi possível entrar. Verifique suas credenciais e tente novamente.",
          );
          setIsSubmitting(false);
        },
      },
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--background)] px-4">
      <div className="w-full max-w-sm rounded-lg border border-[var(--border)] bg-[var(--card)] p-8 shadow-sm">
        <h1 className="mb-1 text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
          Entrar
        </h1>
        <p className="mb-6 text-[14px] text-[var(--muted-foreground)]">
          Acesse o painel administrativo.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="email"
              className="text-[12px] font-semibold leading-[1.2] text-[var(--foreground)]"
            >
              E-mail
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 rounded-md border border-[var(--input)] bg-transparent px-3 text-[14px] outline-none focus:border-[var(--ring)] focus:ring-2 focus:ring-[var(--ring)]"
              autoComplete="email"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="password"
              className="text-[12px] font-semibold leading-[1.2] text-[var(--foreground)]"
            >
              Senha
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-10 rounded-md border border-[var(--input)] bg-transparent px-3 text-[14px] outline-none focus:border-[var(--ring)] focus:ring-2 focus:ring-[var(--ring)]"
              autoComplete="current-password"
            />
          </div>

          {error ? (
            <p className="text-[14px] text-[var(--destructive)]">{error}</p>
          ) : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 h-10 rounded-md bg-[var(--primary)] text-[14px] font-semibold text-[var(--primary-foreground)] disabled:opacity-60"
          >
            {isSubmitting ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
