import { useRouter } from "next/router";
import { useI18n } from "@/i18n";
import StoreButton from "@/components/common/StoreButton";

export default function ProductInfo({
  product,
  quantity,
  onIncrease,
  onDecrease,
  onAddToCart,
  addingToCart,
  cartMessage,
  cartError,
  requiresLogin,
}) {
  const router = useRouter();
  const { t, locale, isRTL } = useI18n();

  if (!product) {
    return null;
  }

  const stock = Number(product.stock ?? 0);
  const isAvailable = Boolean(product.available) && Number.isFinite(stock) && stock > 0;
  const price = Number(product.price || 0);

  return (
    <div
      dir={isRTL ? "rtl" : "ltr"}
      className="order-2 p-6 sm:p-8 lg:p-12">
      <div className="mb-4">
        <span className="rounded-full bg-[color-mix(in srgb, var(--theme-secondary) 14%, white)] px-4 py-2 text-sm font-medium text-[var(--theme-primary)]">
          {product.category_name || t("common.category")}
        </span>
      </div>

      <h1 className="text-3xl font-black tracking-tight text-[var(--theme-foreground)] sm:text-4xl lg:text-5xl">
        {product.name}
      </h1>

      {product.description && (
        <p className="mt-5 max-w-2xl text-base leading-8 text-[var(--theme-muted)]">
          {product.description}
        </p>
      )}

      <div className="my-7 h-px bg-[var(--theme-border)]" />

      <div
        className={`rounded-2xl border p-4 ${
          isAvailable
            ? "border-[color-mix(in srgb, var(--theme-success) 18%, white)] bg-[color-mix(in srgb, var(--theme-success) 8%, white)]"
            : "border-red-100 bg-red-50"
        }`}
      >
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm font-bold text-[var(--theme-foreground)]">
            {t("common.stock")}
          </span>

          <span
            className={`text-sm font-bold ${
              isAvailable ? "text-[var(--theme-success)]" : "text-red-600"
            }`}
          >
            {isAvailable
              ? `${t("common.available")} — ${product.stock} ${t("common.productsCount")}`
              : t("common.unavailable") }
          </span>
        </div>
      </div>

      <div className="mt-5 rounded-[24px] bg-[var(--theme-background)] p-5">
        <span className="block text-sm text-[var(--theme-muted)]">
          {t("common.price")}
        </span>

        <div className="mt-2 flex items-end gap-2">
          <span className="text-3xl font-black text-[var(--theme-primary)]">
            {price.toLocaleString(locale)}
          </span>

          <span className="pb-1 text-sm text-[var(--theme-muted)]">
            {t("common.currency")}
          </span>
        </div>
      </div>

      {isAvailable && (
        <div className="mt-6">
          <span className="mb-3 block text-sm font-bold text-[var(--theme-foreground)]">
            {t("common.quantity")}
          </span>

          <div className="flex w-fit items-center gap-1 rounded-2xl border border-[var(--theme-border)] bg-white p-1">
            <StoreButton onClick={onDecrease} disabled={quantity <= 1 || addingToCart} className="!h-9 !w-9 !min-h-0 !border-0 !shadow-none !rounded-xl !p-0 text-lg" aria-label={t("common.decrease")}>
              {"\u2212"}
            </StoreButton>
            <span className="flex h-9 min-w-10 items-center justify-center rounded-lg bg-gray-50 px-3 text-base font-semibold tabular-nums text-[var(--theme-foreground)]">
              {quantity}
            </span>
            <StoreButton onClick={onIncrease} disabled={quantity >= stock || addingToCart} className="!h-9 !w-9 !min-h-0 !border-0 !shadow-none !rounded-xl !p-0 text-lg" aria-label={t("common.increase")}>
              +
            </StoreButton>
          </div>
        </div>
      )}

      {cartMessage && (
        <>
          <div className="mt-5 rounded-2xl border border-[color-mix(in srgb, var(--theme-success) 20%, white)] bg-[color-mix(in srgb, var(--theme-success) 8%, white)] px-4 py-3 text-sm font-semibold text-[var(--theme-success)]">
            {cartMessage}
          </div>

          <div className="mt-3 flex gap-3">
                        <StoreButton onClick={() => router.push("/cart")} className="flex-1">
              {t("common.viewCart")}
            </StoreButton>

                        <StoreButton onClick={() => router.push("/")} className="flex-1">
              {t("common.continueShopping")}
            </StoreButton>
          </div>
        </>
      )}

      {cartError && (
        <div className="mt-5 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {cartError}

                    <StoreButton onClick={() => router.push("/login")} className="mt-3 w-full">
            {t("common.login")}
          </StoreButton>
        </div>
      )}

            <StoreButton onClick={onAddToCart} disabled={!isAvailable || addingToCart} className="mt-6 w-full">
        {addingToCart ? t("common.adding") : isAvailable ? t("common.addToCart") : t("common.unavailableProduct")}
      </StoreButton>
    </div>
  );
}
