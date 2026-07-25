"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { GripVertical, Trash2 } from "lucide-react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { HOME_SECTION_TYPES, type HomeSectionInput, type HomeSectionType } from "@/lib/validations/home-layout";
import { updateHomeLayout } from "@/server/theme/home-layout";
import { Button } from "@/components/ui/button";

interface HomeLayoutEditorProps {
  sections: HomeSectionInput[];
}

const SECTION_LABELS: Record<HomeSectionType, string> = {
  grid: "Grade de produtos",
  carousel: "Carrossel",
  destaque: "Destaque",
  prova_social: "Prova social",
};

function withOrder(sections: HomeSectionInput[]): HomeSectionInput[] {
  return sections.map((section, index) => ({ ...section, sortOrder: index }));
}

function SectionCard({
  section,
  onRemove,
}: {
  section: HomeSectionInput;
  onRemove: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--background)] px-4 py-3"
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Reordenar seção"
          className="cursor-grab touch-none text-muted-foreground"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" />
        </button>
        <span className="text-[14px] font-medium text-[var(--foreground)]">
          {SECTION_LABELS[section.type]}
        </span>
      </div>
      <button
        type="button"
        aria-label="Remover seção"
        onClick={() => onRemove(section.id)}
        className="rounded-md p-2 text-destructive hover:bg-[var(--muted)]"
      >
        <Trash2 className="size-4" />
      </button>
    </div>
  );
}

export function HomeLayoutEditor({ sections: initialSections }: HomeLayoutEditorProps) {
  const router = useRouter();
  const [sections, setSections] = useState<HomeSectionInput[]>(withOrder(initialSections));
  const [selectedType, setSelectedType] = useState<HomeSectionType>("grid");
  const [isSaving, setIsSaving] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setSections((current) => {
      const oldIndex = current.findIndex((section) => section.id === active.id);
      const newIndex = current.findIndex((section) => section.id === over.id);
      return withOrder(arrayMove(current, oldIndex, newIndex));
    });
  }

  function handleAddSection() {
    setSections((current) =>
      withOrder([
        ...current,
        { id: crypto.randomUUID(), type: selectedType, sortOrder: current.length, config: {} },
      ]),
    );
  }

  function handleRemoveSection(id: string) {
    setSections((current) => withOrder(current.filter((section) => section.id !== id)));
  }

  async function handleSave() {
    setIsSaving(true);
    try {
      await updateHomeLayout(sections);
      toast.success("Layout da home salvo com sucesso — as alterações já estão no ar.");
      router.refresh();
    } catch {
      toast.error(
        "Não foi possível salvar o layout da home. Verifique sua conexão e tente novamente.",
        {
          action: { label: "Tentar novamente", onClick: () => handleSave() },
        },
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="section-type" className="text-[12px] font-semibold text-[var(--foreground)]">
            Adicionar seção
          </label>
          <select
            id="section-type"
            value={selectedType}
            onChange={(event) => setSelectedType(event.target.value as HomeSectionType)}
            className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-[14px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {HOME_SECTION_TYPES.map((type) => (
              <option key={type} value={type}>
                {SECTION_LABELS[type]}
              </option>
            ))}
          </select>
        </div>
        <Button type="button" variant="outline" onClick={handleAddSection}>
          Adicionar seção
        </Button>
      </div>

      {sections.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[var(--border)] py-16 text-center">
          <h2 className="text-[18px] font-semibold leading-[1.2] text-[var(--foreground)]">
            Nenhuma seção adicionada
          </h2>
          <p className="text-[14px] text-[var(--muted-foreground)]">
            Adicione seções acima para compor a página inicial da loja.
          </p>
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
            <div className="flex flex-col gap-2">
              {sections.map((section) => (
                <SectionCard key={section.id} section={section} onRemove={handleRemoveSection} />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <div className="flex items-center justify-end border-t border-[var(--border)] pt-4">
        <Button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
        >
          Salvar layout da home
        </Button>
      </div>
    </div>
  );
}
