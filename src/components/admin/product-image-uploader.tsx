"use client";

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import Image from "next/image";
import Cropper, { type Area } from "react-easy-crop";
import { GripVertical, Star, Trash2 } from "lucide-react";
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
  horizontalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { updateProductImages } from "@/server/products/update-product-images";
import { getCroppedImageBlob } from "@/lib/crop-image";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export interface ProductImageItem {
  id: string;
  url: string;
  altText?: string | null;
  sortOrder: number;
  isCover: boolean;
}

interface ProductImageUploaderProps {
  productId: string;
  images: ProductImageItem[];
}

function withOrder(images: ProductImageItem[]): ProductImageItem[] {
  return images.map((image, index) => ({ ...image, sortOrder: index }));
}

async function uploadProductImage(blob: Blob, contentType: string): Promise<string> {
  const response = await fetch("/api/admin/uploads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ folder: "products", contentType }),
  });
  if (!response.ok) {
    throw new Error("Não foi possível gerar a URL de upload.");
  }
  const { uploadUrl, publicUrl } = (await response.json()) as {
    uploadUrl: string;
    publicUrl: string;
  };
  const putResponse = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: blob,
  });
  if (!putResponse.ok) {
    throw new Error("Não foi possível enviar o arquivo.");
  }
  return publicUrl;
}

function ImageCard({
  image,
  onSetCover,
  onDelete,
}: {
  image: ProductImageItem;
  onSetCover: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: image.id,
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
      className="group relative flex w-40 flex-col gap-2 rounded-lg border border-[var(--border)] bg-[var(--background)] p-2"
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-md bg-[var(--muted)]">
        <Image
          src={image.url}
          alt={image.altText ?? ""}
          fill
          sizes="160px"
          className="object-cover"
          unoptimized
        />
        <button
          type="button"
          aria-label="Reordenar imagem"
          className="absolute top-1 left-1 cursor-grab touch-none rounded bg-black/50 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" />
        </button>
        {image.isCover && (
          <span className="absolute top-1 right-1 rounded bg-[#2563eb] px-1.5 py-0.5 text-[11px] font-semibold text-white">
            Capa
          </span>
        )}
      </div>
      <div className="flex items-center justify-between gap-1">
        <button
          type="button"
          onClick={() => onSetCover(image.id)}
          disabled={image.isCover}
          aria-label="Definir como capa"
          title="Definir como capa"
          className="flex size-11 items-center justify-center rounded-md text-[var(--foreground)] hover:bg-[var(--muted)] disabled:text-[#2563eb] disabled:opacity-100"
        >
          <Star className={image.isCover ? "size-4 fill-[#2563eb] text-[#2563eb]" : "size-4"} />
        </button>
        <button
          type="button"
          onClick={() => onDelete(image.id)}
          aria-label="Excluir imagem"
          className="flex size-11 items-center justify-center rounded-md text-destructive hover:bg-destructive/10"
        >
          <Trash2 className="size-4" />
        </button>
      </div>
    </div>
  );
}

export function ProductImageUploader({ productId, images: initialImages }: ProductImageUploaderProps) {
  const [images, setImages] = useState<ProductImageItem[]>(withOrder(initialImages));
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [cropQueue, setCropQueue] = useState<{ file: File; objectUrl: string }[]>([]);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const currentCrop = cropQueue[0] ?? null;

  function handleFilesSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    const queued = files.map((file) => ({ file, objectUrl: URL.createObjectURL(file) }));
    setCropQueue((current) => [...current, ...queued]);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  const onCropComplete = useCallback((_area: Area, areaPixels: Area) => {
    setCroppedAreaPixels(areaPixels);
  }, []);

  function closeCurrentCrop() {
    setCropQueue((current) => {
      const [first, ...rest] = current;
      if (first) URL.revokeObjectURL(first.objectUrl);
      return rest;
    });
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
  }

  async function handleConfirmCrop() {
    if (!currentCrop || !croppedAreaPixels) return;
    setIsUploading(true);
    try {
      const blob = await getCroppedImageBlob(
        currentCrop.objectUrl,
        croppedAreaPixels,
        currentCrop.file.type || "image/jpeg",
      );
      const publicUrl = await uploadProductImage(blob, currentCrop.file.type || "image/jpeg");
      setImages((current) =>
        withOrder([
          ...current,
          {
            id: crypto.randomUUID(),
            url: publicUrl,
            altText: currentCrop.file.name,
            sortOrder: current.length,
            isCover: current.length === 0,
          },
        ]),
      );
      closeCurrentCrop();
    } catch {
      toast.error("Não foi possível enviar a imagem. Verifique sua conexão e tente novamente.", {
        action: { label: "Tentar novamente", onClick: () => handleConfirmCrop() },
      });
    } finally {
      setIsUploading(false);
    }
  }

  function handleSetCover(id: string) {
    setImages((current) => current.map((image) => ({ ...image, isCover: image.id === id })));
  }

  function handleDeleteImage(id: string) {
    setImages((current) => {
      const filtered = current.filter((image) => image.id !== id);
      const hadCover = current.find((image) => image.id === id)?.isCover;
      const withOrdered = withOrder(filtered);
      if (hadCover && withOrdered.length > 0) {
        withOrdered[0] = { ...withOrdered[0], isCover: true };
      }
      return withOrdered;
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setImages((current) => {
      const oldIndex = current.findIndex((image) => image.id === active.id);
      const newIndex = current.findIndex((image) => image.id === over.id);
      return withOrder(arrayMove(current, oldIndex, newIndex));
    });
  }

  async function handleSaveImages() {
    setIsSaving(true);
    try {
      await updateProductImages(
        productId,
        images.map((image) => ({
          url: image.url,
          altText: image.altText ?? undefined,
          sortOrder: image.sortOrder,
          isCover: image.isCover,
        })),
      );
      toast.success("Imagens salvas com sucesso");
    } catch {
      toast.error("Não foi possível salvar as imagens. Verifique sua conexão e tente novamente.", {
        action: { label: "Tentar novamente", onClick: () => handleSaveImages() },
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFilesSelected}
          className="hidden"
          id="product-image-input"
        />
        <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
          Selecionar imagens
        </Button>
        <Button type="button" onClick={handleSaveImages} disabled={isSaving || images.length === 0}>
          Enviar imagens
        </Button>
      </div>

      {images.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-[var(--border)] py-10 text-center">
          <p className="text-[14px] text-[var(--muted-foreground)]">
            Nenhuma imagem adicionada. Selecione arquivos para começar.
          </p>
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={images.map((i) => i.id)} strategy={horizontalListSortingStrategy}>
            <div className="flex flex-wrap gap-3">
              {images.map((image) => (
                <ImageCard
                  key={image.id}
                  image={image}
                  onSetCover={handleSetCover}
                  onDelete={handleDeleteImage}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <Dialog open={currentCrop !== null} onOpenChange={(open) => !open && closeCurrentCrop()}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Recortar imagem</DialogTitle>
            <DialogDescription>Ajuste o enquadramento e o zoom antes de enviar.</DialogDescription>
          </DialogHeader>
          {currentCrop && (
            <div className="relative h-80 w-full overflow-hidden rounded-md bg-black">
              <Cropper
                image={currentCrop.objectUrl}
                crop={crop}
                zoom={zoom}
                aspect={1}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeCurrentCrop} disabled={isUploading}>
              Cancelar
            </Button>
            <Button type="button" onClick={handleConfirmCrop} disabled={isUploading}>
              {isUploading ? "Enviando..." : "Recortar e enviar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
