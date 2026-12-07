/*
=========================================================
PRODUCT GALLERY
=========================================================

Responsibility:
- Display the main product image
- Display image thumbnails
- Handle image selection
- Display product availability

This component contains UI only.
No API calls or business logic are performed here.

=========================================================
*/

import { useI18n } from "@/i18n";
import StoreButton from "@/components/common/StoreButton";

export default function ProductGallery({
  product,
  selectedImage,
  onSelectImage,
}) {
  const { t } = useI18n();

  /*
  -------------------------------------------------------
  Guard
  -------------------------------------------------------
  */

  if (!product) {
    return null;
  }

  /*
  -------------------------------------------------------
  Normalize Images
  -------------------------------------------------------
  */

  const images = Array.isArray(product.images)
    ? product.images.filter(Boolean)
    : [];

  /*
  -------------------------------------------------------
  Selected Image
  -------------------------------------------------------
  */

  const currentImage = images[selectedImage];

  /*
  -------------------------------------------------------
  Render
  -------------------------------------------------------
  */

  return (
    <div className="order-1 border-b border-[var(--theme-border)] p-5 sm:p-8 lg:order-1 lg:border-b-0 lg:border-l">
      {/* Main Image */}

      <div className="relative aspect-square overflow-hidden rounded-[26px] bg-[var(--theme-surface-muted)]">
        {currentImage ? (
          <img
            src={currentImage.large_url}
            srcSet={`${currentImage.medium_url} 768w, ${currentImage.large_url} 1200w`}
            sizes="(min-width: 1024px) 50vw, 100vw"
            alt={product.name || t("common.image")}
            loading="eager"
            decoding="async"
            className="h-full w-full object-contain p-8 transition duration-300 hover:scale-[1.03] sm:p-12"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-[var(--theme-muted)]">
            {t("common.image")}
          </div>
        )}

        {/* Availability Badge */}

        {product.available && (
          <div className="absolute right-4 top-4 rounded-full bg-[color-mix(in srgb, var(--theme-success) 12%, white)] px-4 py-2 text-sm font-medium text-[var(--theme-success)]">
            {t("common.available")}
          </div>
        )}
      </div>

      {/* Thumbnails */}

      {images.length > 0 && (
        <div className="mt-5 flex gap-3 overflow-x-auto pb-2">
          {images.map((image, index) => {
            const isSelected = selectedImage === index;

            return (
              <StoreButton
                key={`${image.src}-${index}`}
                type="button"
                onClick={() => onSelectImage(index)}
                variant="icon"
                aria-label={`${t("common.image")} ${index + 1}`}
                aria-pressed={isSelected}
                className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 bg-[var(--theme-background)] transition sm:h-24 sm:w-24 lg:h-20 lg:w-20 ${
                  isSelected
                    ? "border-[var(--theme-secondary)]"
                    : "border-transparent hover:border-[var(--theme-secondary)]"
                }`}
              >
                <img
                  src={image.thumbnail_url}
                  alt={`${product.name || t("common.product")} - ${t("common.image")} ${index + 1}`}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-contain p-3"
                />
              </StoreButton>
            );
          })}
        </div>
      )}
    </div>
  );
}
