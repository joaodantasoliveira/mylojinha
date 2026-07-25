"use client";

import { useQueryState } from "nuqs";

const SORT_LABEL = "Ordenar";

const SORT_OPTIONS = [
  { value: "relevance", label: "Mais relevantes" },
  { value: "price_asc", label: "Menor preço" },
  { value: "price_desc", label: "Maior preço" },
  { value: "newest", label: "Mais recentes" },
] as const;

export function SortDropdown() {
  const [sort, setSort] = useQueryState("sort", { defaultValue: "relevance" });

  return (
    <label className="flex items-center gap-2 text-[13px] font-semibold leading-[1.3] text-foreground">
      {SORT_LABEL}
      <select
        value={sort}
        onChange={(e) => setSort(e.target.value)}
        className="h-11 min-h-11 rounded-lg border border-border bg-background px-2 text-base leading-[1.5] text-foreground"
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
