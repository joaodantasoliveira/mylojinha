"use client";

import { useQueryState } from "nuqs";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

interface FilterSheetProps {
  categories: { id: string; name: string; slug: string; parentId: string | null }[];
  sizes: string[];
}

const FILTER_LABEL = "Filtrar";

function useFilterState() {
  const [category, setCategory] = useQueryState("category");
  const [minPrice, setMinPrice] = useQueryState("minPrice");
  const [maxPrice, setMaxPrice] = useQueryState("maxPrice");
  const [size, setSize] = useQueryState("size");
  return { category, setCategory, minPrice, setMinPrice, maxPrice, setMaxPrice, size, setSize };
}

function FilterControls({ categories, sizes }: FilterSheetProps) {
  const { category, setCategory, minPrice, setMinPrice, maxPrice, setMaxPrice, size, setSize } =
    useFilterState();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="text-[13px] font-semibold leading-[1.3] text-foreground">Categoria</p>
        <div className="flex flex-col gap-2">
          <label className="flex min-h-11 items-center gap-2 text-base leading-[1.5] text-foreground">
            <input
              type="radio"
              name="category"
              checked={!category}
              onChange={() => setCategory(null)}
            />
            Todas
          </label>
          {categories.map((cat) => (
            <label
              key={cat.id}
              className="flex min-h-11 items-center gap-2 text-base leading-[1.5] text-foreground"
            >
              <input
                type="radio"
                name="category"
                checked={category === cat.slug}
                onChange={() => setCategory(cat.slug)}
              />
              {cat.name}
            </label>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-[13px] font-semibold leading-[1.3] text-foreground">Preço</p>
        <div className="flex items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            placeholder="Mín."
            value={minPrice ?? ""}
            onChange={(e) => setMinPrice(e.target.value || null)}
            className="h-11 min-h-11 w-full rounded-lg border border-border bg-background px-2 text-base leading-[1.5] text-foreground"
          />
          <span className="text-muted-foreground">–</span>
          <input
            type="number"
            inputMode="numeric"
            placeholder="Máx."
            value={maxPrice ?? ""}
            onChange={(e) => setMaxPrice(e.target.value || null)}
            className="h-11 min-h-11 w-full rounded-lg border border-border bg-background px-2 text-base leading-[1.5] text-foreground"
          />
        </div>
      </div>

      {sizes.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-[13px] font-semibold leading-[1.3] text-foreground">Tamanho</p>
          <div className="flex flex-wrap gap-2">
            {sizes.map((s) => {
              const active = size === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(active ? null : s)}
                  aria-pressed={active}
                  className={`min-h-11 min-w-11 rounded-lg border px-3 text-base leading-[1.5] ${
                    active
                      ? "border-[var(--color-cta)] bg-[var(--color-cta)] text-white"
                      : "border-border bg-background text-foreground hover:bg-muted"
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {(category || minPrice || maxPrice || size) && (
        <Button
          type="button"
          variant="outline"
          aria-label="Remover filtro"
          onClick={() => {
            setCategory(null);
            setMinPrice(null);
            setMaxPrice(null);
            setSize(null);
          }}
        >
          Limpar filtros
        </Button>
      )}
    </div>
  );
}

export function FilterSheet({ categories, sizes }: FilterSheetProps) {
  return (
    <>
      {/* Mobile: bottom-sheet trigger */}
      <div className="lg:hidden">
        <Sheet>
          <SheetTrigger
            render={
              <Button variant="outline">
                {FILTER_LABEL}
              </Button>
            }
          />
          <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto">
            <SheetHeader>
              <SheetTitle>{FILTER_LABEL}</SheetTitle>
            </SheetHeader>
            <div className="px-4 pb-4">
              <FilterControls categories={categories} sizes={sizes} />
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop: persistent sidebar */}
      <aside className="hidden w-60 shrink-0 lg:block">
        <FilterControls categories={categories} sizes={sizes} />
      </aside>
    </>
  );
}
