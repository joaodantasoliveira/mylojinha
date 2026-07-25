"use client";

import { useState } from "react";
import Image from "next/image";
import type { StorefrontProductDetail } from "@/server/storefront/products";

type GalleryImage = StorefrontProductDetail["images"][number];

export function Gallery({ images, title }: { images: GalleryImage[]; title: string }) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (images.length === 0) {
    return (
      <div className="aspect-square w-full rounded-lg bg-muted" aria-hidden="true" />
    );
  }

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:gap-4">
      {/* Desktop thumbnail strip */}
      <div className="hidden shrink-0 lg:flex lg:flex-col lg:gap-2">
        {images.map((image, index) => (
          <button
            key={image.id}
            type="button"
            aria-label={`Ver imagem ${index + 1}`}
            onClick={() => setActiveIndex(index)}
            onMouseEnter={() => setActiveIndex(index)}
            className={`relative size-16 shrink-0 overflow-hidden rounded-md border ${
              index === activeIndex ? "border-[var(--color-cta)]" : "border-border"
            }`}
          >
            <Image
              src={image.url}
              alt={image.altText ?? title}
              fill
              sizes="64px"
              className="object-cover"
            />
          </button>
        ))}
      </div>

      {/* Desktop main image */}
      <div className="relative hidden aspect-square w-full overflow-hidden rounded-lg bg-secondary lg:block">
        <Image
          key={images[activeIndex]?.id}
          src={images[activeIndex]?.url ?? images[0]!.url}
          alt={images[activeIndex]?.altText ?? title}
          fill
          sizes="55vw"
          priority={activeIndex === 0}
          className="object-cover"
        />
      </div>

      {/* Mobile swipeable gallery */}
      <div className="lg:hidden">
        <div
          className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth"
          onScroll={(event) => {
            const el = event.currentTarget;
            const index = Math.round(el.scrollLeft / el.clientWidth);
            if (index !== activeIndex) setActiveIndex(index);
          }}
        >
          {images.map((image, index) => (
            <div
              key={image.id}
              className="relative aspect-square w-full shrink-0 snap-start overflow-hidden bg-secondary"
            >
              <Image
                src={image.url}
                alt={image.altText ?? title}
                fill
                sizes="100vw"
                priority={index === 0}
                className="object-cover"
              />
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <div className="mt-3 flex justify-center gap-1.5">
            {images.map((image, index) => (
              <span
                key={image.id}
                className={`size-1.5 rounded-full ${
                  index === activeIndex ? "bg-[var(--color-cta)]" : "bg-secondary"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
