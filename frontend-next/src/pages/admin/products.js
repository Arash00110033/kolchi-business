import StoreButton from "@/components/common/StoreButton";
import { useStore } from "@/context/StoreContext";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";

import useAuth from "@/hooks/useAuth";
import adminService from "@/services/admin.service";
import authService from "@/services/auth.service";
import { useI18n } from "@/i18n";


const emptyForm = {
  name: "",
  slug: "",
  description: "",
  price: "",
  stock: "",
  category: "",
  image_url: "",
  is_active: true,
};

function getProducts(data) {
  if (Array.isArray(data)) {
    return data;
  }

  return data?.results || [];
}

export default function AdminProductsPage() {
  const { storeId } = useStore();
  const router = useRouter();
  const { loading: authLoading, isAuthenticated } = useAuth();
  const { t, isRTL } = useI18n();

  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [imageFiles, setImageFiles] = useState([]);
  const [primaryImageId, setPrimaryImageId] = useState("");

  async function loadData() {
    const token = authService.getStoredAccessToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      setError("");

      const [productsResponse, categoriesResponse] =
        await Promise.all([
          adminService.getProducts(storeId, token),
          adminService.getCategories(storeId, token),
        ]);

      setProducts(getProducts(productsResponse));
      setCategories(getProducts(categoriesResponse));
    } catch (requestError) {
      if (requestError?.status === 401) {
        router.replace("/login");
        return;
      }

      if (requestError?.status === 403) {
        setError(t("adminProducts.accessDenied"));
      } else {
        setError(t("adminProducts.loadError"));
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    loadData();
  }, [authLoading, isAuthenticated]);

  function resetForm() {
    setEditingId(null);
    clearImageFiles();
    setForm(emptyForm);
    setError("");
  }

  function startCreate() {
    resetForm();
    setIsFormOpen(true);
  }

  function closeForm() {
    if (saving) return;
    setIsFormOpen(false);
    resetForm();
  }

  function startEdit(product) {
    setEditingId(product.id);
    clearImageFiles();

    setForm({
      name: product.name || "",
      slug: product.slug || "",
      description: product.description || "",
      price: product.price ?? "",
      stock: product.stock ?? "",
      category: product.category ?? "",
      image_url: product.image_url || "",
      is_active: Boolean(product.is_active),
    });

    setError("");
    setIsFormOpen(true);
  }

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function handleInvalid(event) {
    const messages = {
      name: t("adminProducts.nameRequired"),
      slug: t("adminProducts.slugRequired"),
      price: t("adminProducts.priceRequired"),
      stock: t("adminProducts.stockRequired"),
    };

    const field = event.currentTarget;

    if (messages[field.name]) {
      field.setCustomValidity(messages[field.name]);
    }
  }

  function handleImageFiles(event) {
    const files = Array.from(event.target.files || []);
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    const maxBytes = 5 * 1024 * 1024;
    const remaining = Math.max(0, 8 - imageFiles.length);
    const nextFiles = [];
    let rejected = false;

    for (const file of files) {
      if (!allowedTypes.includes(file.type) || file.size > maxBytes) {
        rejected = true;
        continue;
      }
      if (imageFiles.length + nextFiles.length >= 8) {
        rejected = true;
        continue;
      }

      nextFiles.push({
        id: `${file.name}-${file.size}-${file.lastModified}-${nextFiles.length}`,
        file,
        preview: URL.createObjectURL(file),
      });
    }

    if (rejected) {
      setError("حداکثر ۸ تصویر با فرمت JPEG، PNG یا WebP و حجم حداکثر ۵ مگابایت مجاز است.");
    } else {
      setError("");
    }

    if (nextFiles.length > 0) {
      setImageFiles((current) => [...current, ...nextFiles]);
      setPrimaryImageId((current) => current || nextFiles[0].id);
    }
    event.target.value = "";
  }

  function removeImageFile(id) {
    const target = imageFiles.find((item) => item.id === id);
    if (target?.preview) URL.revokeObjectURL(target.preview);

    const remaining = imageFiles.filter((item) => item.id !== id);
    setImageFiles(remaining);

    if (primaryImageId === id) {
      setPrimaryImageId(remaining[0]?.id || "");
    }
  }

  function clearImageFiles() {
    setImageFiles((current) => {
      current.forEach((item) => {
        if (item.preview) URL.revokeObjectURL(item.preview);
      });
      return [];
    });
    setPrimaryImageId("");
  }

  function handleInput(event) {
    event.currentTarget.setCustomValidity("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const token = authService.getStoredAccessToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description.trim(),
        price: form.price,
        stock: Number(form.stock),
        image_url: form.image_url.trim(),
        is_active: form.is_active,
      };

      if (form.category !== "") {
        payload.category = Number(form.category);
      } else {
        payload.category = null;
      }

      let requestData = payload;
      if (imageFiles.length > 0) {
        const multipart = new FormData();
        Object.entries(payload).forEach(([key, value]) => {
          multipart.append(key, value === null ? "" : String(value));
        });
        imageFiles.forEach((item) => multipart.append("image_files", item.file));

        const selectedIndex = imageFiles.findIndex((item) => item.id === primaryImageId);
        multipart.append("primary_image_index", String(selectedIndex >= 0 ? selectedIndex : 0));
        requestData = multipart;
      }

      if (editingId) {
        await adminService.updateProduct(storeId, editingId, requestData, token);
      } else {
        await adminService.createProduct(storeId, requestData, token);
      }

      setIsFormOpen(false);
      resetForm();
      await loadData();
    } catch (requestError) {
      if (requestError?.status === 401) {
        router.replace("/login");
        return;
      }

      if (requestError?.status === 403) {
        setError(t("adminProducts.operationDenied"));
      } else if (requestError?.status === 400) {
        const data = requestError?.data;

        setError(
          data?.detail ||
            data?.name?.[0] ||
            data?.slug?.[0] ||
            data?.price?.[0] ||
            data?.stock?.[0] ||
            t("adminProducts.invalidProduct")
        );
      } else {
        setError(t("adminProducts.saveError"));
      }
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(product) {
    const token = authService.getStoredAccessToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      setError("");

      await adminService.updateProduct(
        storeId,
        product.id,
        {
          is_active: !product.is_active,
        },
        token
      );

      await loadData();
    } catch (requestError) {
      if (requestError?.status === 401) {
        router.replace("/login");
        return;
      }

      setError(t("adminProducts.toggleError"));
    }
  }

  async function handleDelete(product) {
    const confirmed = window.confirm(
      t("adminProducts.deleteConfirm").replace("{name}", product.name)
    );

    if (!confirmed) {
      return;
    }

    const token = authService.getStoredAccessToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      setError("");

      await adminService.deleteProduct(
        storeId,
        product.id,
        token
      );

      if (editingId === product.id) {
        setIsFormOpen(false);
        resetForm();
      }

      await loadData();
    } catch (requestError) {
      if (requestError?.status === 401) {
        router.replace("/login");
        return;
      }

      setError(requestError?.message || t("adminProducts.deleteError"));
    }
  }

  if (authLoading || loading) {
    return (
      <main
        dir={isRTL ? "rtl" : "ltr"}
        className="min-h-screen bg-[var(--theme-background)] px-5 py-10"
      >
        <div className="mx-auto max-w-6xl rounded-[28px] border border-[var(--theme-border)] bg-white p-8">
          <p className="text-sm font-semibold text-[var(--theme-muted)]">
            {t("adminProducts.loading")}
          </p>
        </div>
      </main>
    );
  }

  return (
    <main
      dir={isRTL ? "rtl" : "ltr"}
      data-kolchi-marker="KOLCHI_LUXURY_PRODUCT_UI_V3"
      className="min-h-screen px-4 py-8 sm:px-6 lg:px-8"
      style={{
        background: "var(--theme-background)",
        color: "var(--theme-text)",
      }}
    >
      <div className="mx-auto max-w-7xl space-y-6">

        <section
          className="overflow-hidden rounded-[30px] border p-6 shadow-sm sm:p-8"
          style={{
            borderColor: "var(--theme-border)",
            background:
              "linear-gradient(135deg, var(--theme-background), var(--theme-surface, var(--theme-background)))",
          }}
        >
          <div className="flex flex-col-reverse gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-col items-start gap-3">
                <p
                  className="text-xs font-bold uppercase tracking-[0.18em]"
                  style={{ color: "var(--theme-primary)" }}
                >
                  {t("adminProducts.managementPanel")}
                </p>
                <StoreButton href="/admin" variant="custom">{t("adminProducts.backToManagement")}</StoreButton>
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
                  {products.length}
                </div>
                <div
                  className="mt-1 text-xs"
                  style={{ color: "var(--theme-muted)" }}
                >
                  {t("adminProducts.products")}
                </div>
              </div>
            </div>

            <div className="max-w-2xl">
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                {t("adminProducts.title")}
              </h1>
              <p
                className="mt-3 text-sm leading-7 sm:text-base"
                style={{ color: "var(--theme-muted)" }}
              >
                {t("adminProducts.description")}
              </p>
            </div>
          </div>
        </section>

        {error && !isFormOpen && (
          <div
            className="rounded-2xl border px-4 py-3 text-sm"
            style={{
              borderColor: "var(--theme-border)",
              color: "var(--theme-danger, #b91c1c)",
              background: "var(--theme-background)",
            }}
          >
            {error}
          </div>
        )}

        {isFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
            <section
              className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[28px] border p-5 shadow-xl sm:p-7"
              style={{
                borderColor: "var(--theme-border)",
                background: "var(--theme-background)",
              }}
            >
          <div className="mb-6">
            <h2 className="text-xl font-bold">
              {editingId
                ? t("adminProducts.edit")
                : t("adminProducts.createProduct")}
            </h2>

            <p
              className="mt-1 text-sm"
              style={{ color: "var(--theme-muted)" }}
            >
              {t("adminProducts.formDescription")}
            </p>
          </div>

          {error && (
            <div
              className="rounded-2xl border px-4 py-3 text-sm"
              style={{
                borderColor: "var(--theme-border)",
                color: "var(--theme-danger, #b91c1c)",
                background: "var(--theme-background)",
              }}
            >
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="grid gap-5 sm:grid-cols-2"
          >
            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm font-semibold">
                {t("adminProducts.name")}
              </label>

              <input
                value={form.name}
                onChange={(event) =>
                  updateField("name", event.target.value)
                }
                name="name"
                placeholder={t("adminProducts.namePlaceholder")}
                className="w-full rounded-2xl border px-4 py-3 text-sm outline-none transition"
                style={{
                  borderColor: "var(--theme-border)",
                  background: "var(--theme-background)",
                }}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                {t("adminProducts.slug")}
              </label>

              <input
                value={form.slug}
                onChange={(event) =>
                  updateField("slug", event.target.value)
                }
                name="slug"
                className="w-full rounded-2xl border px-4 py-3 text-sm outline-none"
                style={{
                  borderColor: "var(--theme-border)",
                  background: "var(--theme-background)",
                }}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                {t("adminProducts.priceLabel")}
              </label>

              <input
                value={form.price}
                onChange={(event) =>
                  updateField("price", event.target.value)
                }
                name="price"
                type="number"
                min="0"
                className="w-full rounded-2xl border px-4 py-3 text-sm outline-none"
                style={{
                  borderColor: "var(--theme-border)",
                  background: "var(--theme-background)",
                }}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                {t("adminProducts.stockLabel")}
              </label>

              <input
                value={form.stock}
                onChange={(event) =>
                  updateField("stock", event.target.value)
                }
                name="stock"
                type="number"
                min="0"
                className="w-full rounded-2xl border px-4 py-3 text-sm outline-none"
                style={{
                  borderColor: "var(--theme-border)",
                  background: "var(--theme-background)",
                }}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                دسته‌بندی
              </label>

              <select
                value={form.category}
                onChange={(event) =>
                  updateField("category", event.target.value)
                }
                name="category"
                className="w-full rounded-2xl border px-4 py-3 text-sm outline-none"
                style={{
                  borderColor: "var(--theme-border)",
                  background: "var(--theme-background)",
                }}
              >
                <option value="">انتخاب دسته‌بندی</option>

                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm font-semibold">
                تصویر محصول
              </label>

              <input
                id="product-image-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleImageFiles}
                className="sr-only"
              />

              <StoreButton
                type="button"
                variant="custom"
                onClick={() => document.getElementById("product-image-upload")?.click()}
              >
                انتخاب عکس محصول
              </StoreButton>

              <p
                className="mt-2 text-xs"
                style={{ color: "var(--theme-muted)" }}
              >
                انتخاب چند تصویر فعال است؛ ارسال واقعی در مرحله آپلود سرور انجام می‌شود.
              </p>

              {imageFiles.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {imageFiles.map((item, index) => (
                    <div
                      key={item.id}
                      className="relative overflow-hidden rounded-2xl border"
                      style={{ borderColor: "var(--theme-border)" }}
                    >
                      <img
                        src={item.preview}
                        alt={`تصویر محصول ${index + 1}`}
                        className="aspect-square w-full object-contain p-2"
                        loading="lazy"
                        decoding="async"
                      />

                      <StoreButton
                        type="button"
                        onClick={() => setPrimaryImageId(item.id)}
                        variant={primaryImageId === item.id ? "default" : "secondary"}
                        className="absolute bottom-2 left-2 !min-w-0 !min-h-0 !px-3 !py-2 text-xs"
                      >
                        {primaryImageId === item.id ? "تصویر اصلی" : "انتخاب تصویر اصلی"}
                      </StoreButton>

                      <StoreButton
                        type="button"
                        onClick={() => removeImageFile(item.id)}
                        variant="danger"
                        className="absolute right-2 top-2 !min-w-0 !min-h-0 !px-3 !py-2 text-xs"
                      >
                        حذف
                      </StoreButton>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm font-semibold">
                توضیحات
              </label>

              <textarea
                value={form.description}
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
                name="description"
                rows={4}
                className="w-full resize-none rounded-2xl border px-4 py-3 text-sm outline-none"
                style={{
                  borderColor: "var(--theme-border)",
                  background: "var(--theme-background)",
                }}
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap gap-3 pt-2">
              <StoreButton
                type="submit"
                disabled={saving}
              >
                {saving
                  ? t("adminProducts.saving")
                  : editingId
                    ? t("adminProducts.saveChanges")
                    : t("adminProducts.createProduct")}
              </StoreButton>

              <StoreButton
                variant="custom"
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-xl border border-[var(--theme-border)] px-5 py-3 text-sm font-medium text-[var(--theme-muted)] transition hover:bg-[var(--theme-surface-muted)] disabled:opacity-50"
              >
                انصراف
              </StoreButton>
            </div>
          </form>
            </section>
          </div>
        )}

        <section
          className="rounded-[28px] border p-5 shadow-sm sm:p-7"
          style={{
            borderColor: "var(--theme-border)",
            background: "var(--theme-background)",
          }}
        >
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold">
                {t("adminProducts.products")}
              </h2>

              <p
                className="mt-1 text-sm"
                style={{ color: "var(--theme-muted)" }}
              >
                {products.length} محصول
              </p>
            </div>
            <StoreButton
              type="button"
              onClick={startCreate}
            >
              {t("adminProducts.createProduct")}
            </StoreButton>
          </div>

          {products.length === 0 ? (
            <div
              className="rounded-2xl border px-5 py-12 text-center text-sm"
              style={{
                borderColor: "var(--theme-border)",
                color: "var(--theme-muted)",
              }}
            >
              هنوز محصولی ثبت نشده است.
            </div>
          ) : (
            <div
              className="overflow-x-auto rounded-2xl border"
              style={{ borderColor: "var(--theme-border)" }}
            >
              <table className="w-full min-w-[1050px] border-collapse text-sm">
                <thead>
                  <tr
                    className="text-right"
                    style={{
                      background: "var(--theme-muted)",
                      color: "var(--theme-background)",
                    }}
                  >
                    <th className="px-4 py-4 font-semibold">
                      {t("adminProducts.products")}
                    </th>
                    <th className="px-4 py-4 font-semibold">
                      {t("adminProducts.category")}
                    </th>
                    <th className="px-4 py-4 font-semibold">
                      {t("adminProducts.slug")}
                    </th>
                    <th className="px-4 py-4 font-semibold">
                      {t("adminProducts.priceLabel")}
                    </th>
                    <th className="px-4 py-4 font-semibold">
                      {t("adminProducts.stockLabel")}
                    </th>
                    <th className="px-4 py-4 font-semibold">وضعیت</th>
                    <th className="px-4 py-4 text-center font-semibold">
                      عملیات
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {products.map((product) => (
                    <tr
                      key={product.id}
                      className="border-t transition hover:bg-black/[0.025]"
                      style={{ borderColor: "var(--theme-border)" }}
                    >
                      <td className="px-4 py-4">
                        <div className="flex min-w-[220px] items-center gap-3">
                          {product.image_url ? (
                            <img
                              src={product.image_url}
                              alt={product.name}
                              loading="lazy"
                              className="h-12 w-12 shrink-0 rounded-xl border object-cover"
                              style={{ borderColor: "var(--theme-border)" }}
                            />
                          ) : (
                            <div
                              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-lg font-bold"
                              style={{
                                background: "var(--theme-border)",
                                color: "var(--theme-muted)",
                              }}
                            >
                              {(product.name || "؟").slice(0, 1)}
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="truncate font-bold">
                              {product.name}
                            </div>
                            {product.description && (
                              <div
                                className="mt-1 max-w-[230px] truncate text-xs"
                                style={{ color: "var(--theme-muted)" }}
                              >
                                {product.description}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        {product.category_name || "—"}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          dir="ltr"
                          className="inline-block max-w-[170px] truncate text-xs"
                          style={{ color: "var(--theme-muted)" }}
                        >
                          {product.slug || "—"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 font-semibold">
                        {product.price}
                      </td>

                      <td className="px-4 py-4 font-semibold">
                        {product.stock}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className="inline-flex whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold"
                          style={{
                            borderColor: "var(--theme-border)",
                            color: product.is_active
                              ? "var(--theme-primary)"
                              : "var(--theme-muted)",
                          }}
                        >
                          {product.is_active
                            ? t("adminProducts.active")
                            : t("adminProducts.inactive")}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <StoreButton
                            variant="custom"
                            type="button"
                            onClick={() => startEdit(product)}
                            className="rounded-xl border border-[var(--theme-border)] px-4 py-2 text-xs font-bold transition hover:bg-black/5"
                          >
                            {t("adminProducts.edit")}
                          </StoreButton>

                          <StoreButton
                            variant="custom"
                            type="button"
                            onClick={() => toggleActive(product)}
                            aria-label={product.is_active
                              ? t("adminProducts.deactivate")
                              : t("adminProducts.activate")}
                            aria-pressed={Boolean(product.is_active)}
                            className={`!min-w-0 !min-h-0 !p-1 inline-flex h-8 w-14 items-center justify-start rounded-full transition ${
                              product.is_active
                                ? "bg-emerald-50"
                                : "bg-black/[0.025]"
                            }`}
                          >
                            <span
                              className={`relative h-6 w-11 rounded-full transition ${
                                product.is_active
                                  ? "bg-emerald-500"
                                  : "bg-gray-300"
                              }`}
                            >
                              <span
                                className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition ${
                                  product.is_active
                                    ? "right-1"
                                    : "right-6"
                                }`}
                              />
                            </span>
                          </StoreButton>

                          <StoreButton
                            variant="custom"
                            type="button"
                            onClick={() => handleDelete(product)}
                            className="!min-w-0 !min-h-0 rounded-xl border border-red-100 px-4 py-2 text-xs font-bold text-red-600 transition hover:bg-red-50"
                          >
                            {t("adminProducts.delete")}
                          </StoreButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
