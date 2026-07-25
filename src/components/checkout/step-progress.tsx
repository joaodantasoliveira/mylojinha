"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS: { step: 1 | 2 | 3 | 4; label: string; href: string }[] = [
  { step: 1, label: "Identificação", href: "/checkout/identificacao" },
  { step: 2, label: "Entrega", href: "/checkout/entrega" },
  { step: 3, label: "Pagamento", href: "/checkout/pagamento" },
  { step: 4, label: "Revisão", href: "/checkout/revisao" },
];

function stepFromPathname(pathname: string): 1 | 2 | 3 | 4 {
  const matched = STEPS.find((s) => pathname.startsWith(s.href));
  return matched?.step ?? 1;
}

/**
 * 4-segment checkout step progress indicator (per 04-UI-SPEC.md's "Checkout
 * Layout Conventions"). Self-derives the active step from usePathname() so
 * the parent checkout/layout.tsx can stay a Server Component and never pass
 * a server-computed step prop; `currentStep` is accepted as an optional
 * override for callers (e.g. tests) that need explicit control.
 */
export function StepProgress({ currentStep }: { currentStep?: 1 | 2 | 3 | 4 }) {
  const pathname = usePathname();

  if (pathname.includes("/obrigado/")) {
    return null;
  }

  const activeStep = currentStep ?? stepFromPathname(pathname);

  return (
    <nav aria-label="Progresso do checkout" className="flex h-10 items-center justify-center gap-2 px-4">
      {STEPS.map(({ step, label, href }, index) => {
        const isCompleted = step < activeStep;
        const isActive = step === activeStep;
        const isFuture = step > activeStep;

        const circle = (
          <span
            className={cn(
              "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold leading-[1.3]",
              isCompleted && "bg-[var(--color-cta)] text-white",
              isActive && "border-2 border-[var(--color-cta)] text-[var(--color-cta)]",
              isFuture && "bg-muted text-muted-foreground",
            )}
          >
            {isCompleted ? <Check className="size-3.5" /> : step}
          </span>
        );

        const labelSpan = (
          <span
            className={cn(
              "hidden min-[375px]:inline text-[13px] font-semibold leading-[1.3]",
              isActive && "text-foreground",
              isCompleted && "text-foreground",
              isFuture && "text-muted-foreground",
            )}
          >
            {label}
          </span>
        );

        return (
          <div key={step} className="flex items-center gap-2">
            {isCompleted ? (
              <Link href={href} className="flex items-center gap-1.5">
                {circle}
                {labelSpan}
              </Link>
            ) : (
              <span className="flex items-center gap-1.5">
                {circle}
                {labelSpan}
              </span>
            )}
            {index < STEPS.length - 1 && <span className="h-px w-4 bg-border sm:w-8" />}
          </div>
        );
      })}
    </nav>
  );
}
