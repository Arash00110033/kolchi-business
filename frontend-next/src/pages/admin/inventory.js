import StoreButton from "@/components/common/StoreButton";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";

import { useStore } from "@/context/StoreContext";
import useAuth from "@/hooks/useAuth";
import adminService from "@/services/admin.service";
import authService from "@/services/auth.service";
import { useI18n } from "@/i18n";

export default function InventoryPage() {
  const router = useRouter();
  const { storeId } = useStore();
  const { loading: authLoading, isAuthenticated } = useAuth();
  const { t, isRTL } = useI18n();

  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantity, setQuantity] = useState("");
  const [transactionType, setTransactionType] = useState("restock");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const getInventory = (data) => {
    if (Array.isArray(data)) {
      return data;
    }

    return Array.isArray(data?.results) ? data.results : [];
  };

  const loadInventory = async () => {
    const token = authService.getStoredAccessToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [inventoryResponse, productsResponse] = await Promise.all([
        adminService.getInventory(storeId, token),
        adminService.getProducts(storeId, token),
      ]);

      const inventoryItems = getInventory(inventoryResponse);
      const products = getInventory(productsResponse);
      const inventoryMap = new Map(inventoryItems.map((item) => [item.product_id, item]));

      setInventory(
        products.map((product) => {
          const inventoryItem = inventoryMap.get(product.id);

          if (inventoryItem) {
            return {
              ...inventoryItem,
              product_name: inventoryItem.product_name || product.name,
              category_name: product.category_name || "",
              stock: product.stock,
            };
          }

          return {
            product_id: product.id,
            product_name: product.name,
            name: product.name,
            category_name: product.category_name || "",
            stock: product.stock,
          };
        })
      );
    } catch (err) {
      if (err?.response?.status === 401) {
        router.replace("/login");
        return;
      }

      if ([403, 404].includes(err?.response?.status)) {
        setError(t("adminInventory.accessDenied"));
      } else {
        setError(t("adminInventory.loadError"));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    if (!storeId) {
      setLoading(false);
      return;
    }

    loadInventory();
  }, [authLoading, isAuthenticated, storeId]);

  const startAdjust = (product) => {
    setSelectedProduct(product);
    setQuantity("");
    setTransactionType("restock");
    setNote("");
    setError("");
  };

  const closeAdjust = () => {
    if (saving) {
      return;
    }

    setSelectedProduct(null);
    setQuantity("");
    setNote("");
  };

  const handleAdjust = async (event) => {
    event.preventDefault();

    const token = authService.getStoredAccessToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    const parsedQuantity = Number.parseInt(quantity, 10);

    if (!Number.isInteger(parsedQuantity) || parsedQuantity === 0) {
      setError(t("adminInventory.invalidQuantity"));
      return;
    }

    if (
      transactionType === "restock" &&
      parsedQuantity < 0
    ) {
      setError(t("adminInventory.positiveRestock"));
      return;
    }

    if (
      transactionType === "return" &&
      parsedQuantity < 0
    ) {
      setError(t("adminInventory.positiveReturn"));
      return;
    }

    if (!selectedProduct?.product_id) {
      setError(t("adminInventory.invalidAdjustment"));
      return;
    }

    setSaving(true);
    setError("");

    try {
      await adminService.adjustInventory(
        storeId,
        selectedProduct.product_id,
        {
          quantity: parsedQuantity,
          transaction_type: transactionType,
          note: note.trim(),
        },
        token
      );

      closeAdjust();
      await loadInventory();
    } catch (err) {
      if (err?.response?.status === 401) {
        router.replace("/login");
        return;
      }

      if ([403, 404].includes(err?.response?.status)) {
        setError(t("adminInventory.updateAccessDenied"));
      } else if (err?.response?.status === 400) {
        setError(t("adminInventory.invalidAdjustment"));
      } else {
        setError(t("adminInventory.updateError"));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <main
      dir={isRTL ? "rtl" : "ltr"}
      className="min-h-screen bg-[var(--theme-surface-muted)] px-4 py-8"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col-reverse gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col items-start gap-3">
              <p className="text-xs font-bold tracking-widest text-[var(--theme-muted)]">
                {t("adminDashboard.dashboard")}
              </p>
              <StoreButton href="/admin">
                {t("adminInventory.backToManagement")}
              </StoreButton>
            </div>
            <div
              className="min-w-[110px] rounded-2xl border px-5 py-4 text-center"
              style={{
                borderColor: "var(--theme-border)",
                background: "var(--theme-background)",
              }}
            >
              <div
                className="text-2xl font-bold"
                style={{ color: "var(--theme-primary)" }}
              >
                {inventory.length}
              </div>
              <div
                className="mt-1 text-xs"
                style={{ color: "var(--theme-muted)" }}
              >
                {t("adminInventory.title")}
              </div>
            </div>
          </div>
          <div className="max-w-2xl">
            <h1 className="text-3xl font-bold text-[var(--theme-foreground)]">
              {t("adminInventory.title")}
            </h1>
            <p className="text-sm text-[var(--theme-muted)]">
              {t("adminInventory.description")}
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <section className="overflow-hidden rounded-[28px] border border-[var(--theme-border)] bg-[var(--theme-surface)] shadow-[0_16px_45px_rgba(0,0,0,0.06)]">
          <div className="border-b border-[var(--theme-border)] px-6 py-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-[var(--theme-foreground)]">
                  {t("adminInventory.inventory")}
                </h2>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="px-6 py-12 text-center text-sm text-[var(--theme-muted)]">
              {t("adminInventory.loading")}
            </div>
          ) : inventory.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-[var(--theme-muted)]">
              {t("adminInventory.empty")}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-separate border-spacing-y-1">
                <thead className="bg-[var(--theme-surface-muted)]">
                  <tr>
                    <th className="px-6 py-3 text-start text-xs font-semibold text-[var(--theme-muted)]">
                      {t("adminProducts.name")}
                    </th>

                    <th className="px-6 py-3 text-start text-xs font-semibold text-[var(--theme-muted)]">
                      {t("adminInventory.currentStock")}
                    </th>

                    <th className="px-6 py-3 text-start text-xs font-semibold text-[var(--theme-muted)]">
                      {t("adminInventory.productId")}
                    </th>

                    <th className="px-6 py-3 text-end text-xs font-semibold text-[var(--theme-muted)]">
                      {t("adminInventory.adjustInventory")}
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {Object.entries(
                    inventory.reduce((groups, item) => {
                      const category = item.category_name || "بدون دسته‌بندی";
                      if (!groups[category]) groups[category] = [];
                      groups[category].push(item);
                      return groups;
                    }, {})
                  ).map(([category, items]) => (
                    <React.Fragment key={category}>
                      <tr>
                        <td
                          colSpan={4}
                          className="border-y border-r-4 border-[var(--theme-border)] border-r-[var(--theme-primary)] bg-[color-mix(in_srgb,var(--theme-primary)_10%,var(--theme-background))] px-6 py-4 text-sm font-extrabold text-[var(--theme-foreground)]"
                        >
                          {category}
                          <span className="mr-2 inline-flex rounded-full border border-[var(--theme-border)] bg-[var(--theme-background)] px-2.5 py-1 text-xs font-bold text-[var(--theme-muted)]">
                            ({items.length})
                          </span>
                        </td>
                      </tr>

                      {items.map((item) => (
                        <tr key={item.product_id} className="transition-colors hover:bg-[var(--theme-surface-muted)]">
                      <td className="rounded-s-xl px-6 py-4 text-sm font-bold text-[var(--theme-foreground)]">
                        {item.product_name ||
                          item.name ||
                          t("adminProducts.unknownProduct")}
                      </td>

                      <td className="px-6 py-4 text-sm text-[var(--theme-foreground)]">
                        <span className="inline-flex min-w-14 justify-center rounded-full border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3 py-1.5 font-bold tabular-nums">{item.quantity ?? item.stock ?? 0}</span>
                      </td>

                      <td className="px-6 py-4 text-sm text-[var(--theme-muted)]">
                        <span className="inline-flex rounded-lg bg-[var(--theme-surface-muted)] px-2.5 py-1.5 font-mono text-xs">#{item.product_id}</span>
                      </td>

                      <td className="rounded-e-xl px-6 py-4 text-end">
                        <StoreButton variant="custom"
                          type="button"
                          onClick={() => startAdjust(item)}
                          className="min-w-0 min-h-0 rounded-xl bg-[var(--theme-primary)] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-90"
                        >
                          {t("adminInventory.adjustInventory")}
                        </StoreButton>
                      </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[var(--theme-surface)] p-6 shadow-xl">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-[var(--theme-foreground)]">
                {t("adminInventory.adjustInventory")}
              </h2>

              <p className="mt-1 text-sm text-[var(--theme-muted)]">
                {selectedProduct.product_name ||
                  selectedProduct.name ||
                  t("adminProducts.unknownProduct")}
              </p>
            </div>

            <form onSubmit={handleAdjust} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-[var(--theme-muted)]">
                  {t("adminInventory.transactionType")}
                </label>

                <select
                  value={transactionType}
                  onChange={(event) =>
                    setTransactionType(event.target.value)
                  }
                  disabled={saving}
                  className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface)] px-4 py-3 text-sm outline-none transition focus:border-[var(--theme-primary)]"
                >
                  <option value="restock">
                    {t("adminInventory.restock")}
                  </option>

                  <option value="return">
                    {t("adminInventory.return")}
                  </option>

                  <option value="adjustment">
                    {t("adminInventory.adjustment")}
                  </option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-[var(--theme-muted)]">
                  {t("adminInventory.quantity")}
                </label>

                <input
                  type="number"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  disabled={saving}
                  placeholder={
                    transactionType === "adjustment"
                      ? t("adminInventory.positiveOrNegativeExample")
                      : t("adminInventory.positiveExample")
                  }
                  className="w-full rounded-xl border border-[var(--theme-border)] px-4 py-3 text-sm outline-none transition focus:border-[var(--theme-primary)]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-[var(--theme-muted)]">
                  {t("adminInventory.note")}
                </label>

                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  disabled={saving}
                  rows={3}
                  placeholder={t("adminInventory.notePlaceholder")}
                  className="w-full resize-none rounded-xl border border-[var(--theme-border)] px-4 py-3 text-sm outline-none transition focus:border-[var(--theme-primary)]"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <StoreButton variant="custom"
                  type="button"
                  onClick={closeAdjust}
                  disabled={saving}
                  className="rounded-xl border border-[var(--theme-border)] px-5 py-3 text-sm font-medium text-[var(--theme-muted)] transition hover:bg-[var(--theme-surface-muted)] disabled:opacity-50"
                >
                  {t("adminInventory.cancel")}
                </StoreButton>

                <StoreButton variant="custom"
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[var(--theme-primary)] px-5 py-3 text-sm font-medium text-white transition hover:bg-[var(--theme-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? t("adminInventory.saving")
                    : t("adminInventory.submitAdjustment")}
                </StoreButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
