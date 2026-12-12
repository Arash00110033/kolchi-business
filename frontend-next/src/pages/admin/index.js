import PageHeader from "@/components/common/PageHeader";
import StoreButton from "@/components/common/StoreButton";
import { useStore } from "@/context/StoreContext";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import BackToStoreButton from "@/components/common/BackToStoreButton";
import useAuth from "@/hooks/useAuth";
import { useI18n } from "@/i18n";
import adminService from "@/services/admin.service";
import authService from "@/services/auth.service";


function getList(data) {
  if (Array.isArray(data)) {
    return data;
  }

  return data?.results || [];
}

export default function AdminPage() {
  const { storeId } = useStore();
  const router = useRouter();
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const { t, isRTL } = useI18n();

  const [checking, setChecking] = useState(true);
  const [store, setStore] = useState(null);
  const [stats, setStats] = useState({
    products: 0,
    categories: 0,
    orders: 0,
    members: 0,
  });

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [form, setForm] = useState({
    name: "",
    description: "",
    is_active: true,
  });

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    let mounted = true;

    async function loadDashboard() {
      try {
        const token = authService.getStoredAccessToken();

        if (!token) {
          router.replace("/login");
          return;
        }

        const [storeData, productsData, categoriesData, ordersData, membersData] =
          await Promise.all([
            adminService.getStore(storeId, token),
            adminService.getProducts(storeId, token),
            adminService.getCategories(storeId, token),
            adminService.getOrders(storeId, token),
            adminService.getMembers(storeId, token),
          ]);

        if (!mounted) {
          return;
        }

        setStore(storeData);

        setForm({
          name: storeData?.name || "",
          description: storeData?.description || "",
          is_active: Boolean(storeData?.is_active),
        });

        setStats({
          products: getList(productsData).length,
          categories: getList(categoriesData).length,
          orders: getList(ordersData).length,
          members: getList(membersData).length,
        });

        setError("");
      } catch (requestError) {
        if (!mounted) {
          return;
        }

        if (requestError?.status === 401) {
          router.replace("/login");
          return;
        }

        if (
          requestError?.status === 403 ||
          requestError?.status === 404
        ) {
          setError(t("adminDashboard.accessDenied"));
        } else {
          setError(t("adminDashboard.loadError"));
        }
      } finally {
        if (mounted) {
          setChecking(false);
        }
      }
    }

    loadDashboard();

    return () => {
      mounted = false;
    };
  }, [authLoading, isAuthenticated, router, t]);

  async function handleSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setSaved(false);
    setError("");

    try {
      const token = authService.getStoredAccessToken();

      if (!token) {
        router.replace("/login");
        return;
      }

      const updatedStore = await adminService.updateStore(
        storeId,
        form,
        token
      );

      setStore(updatedStore);

      setForm({
        name: updatedStore?.name || "",
        description: updatedStore?.description || "",
        is_active: Boolean(updatedStore?.is_active),
      });

      setSaved(true);
    } catch (requestError) {
      if (requestError?.status === 401) {
        router.replace("/login");
        return;
      }

      if (requestError?.status === 403) {
        setError(t("adminDashboard.editDenied"));
      } else {
        setError(t("adminDashboard.saveError"));
      }
    } finally {
      setSaving(false);
    }
  }

  if (authLoading || checking) {
    return (
      <main
        dir={isRTL ? "rtl" : "ltr"}
        className="min-h-screen bg-[var(--theme-background)] px-5 py-10"
      >
        <div className="mx-auto max-w-6xl rounded-[28px] border border-[var(--theme-border)] bg-white p-8">
          <p className="text-sm font-semibold text-[var(--theme-muted)]">
            {t("adminDashboard.loading")}
          </p>
        </div>
      </main>
    );
  }

  if (error && !store) {
    return (
      <main
        dir={isRTL ? "rtl" : "ltr"}
        className="min-h-screen bg-[var(--theme-background)] px-5 py-10"
      >
        <div className="mx-auto max-w-6xl rounded-[28px] border border-[var(--theme-border)] bg-white p-8">
          <h1 className="text-2xl font-black text-[var(--theme-primary)]">
            {t("adminDashboard.title")}
          </h1>

          <p className="mt-4 text-sm font-semibold text-red-700">
            {error}
          </p>

          <BackToStoreButton t={t} translationKey="adminDashboard.backToStore" />
        </div>
      </main>
    );
  }

  const managementCards = [
    {
      title: t("adminDashboard.products"),
      description: t("adminDashboard.productsDescription"),
      icon: "products",
      href: "/admin/products",
      label: t("adminDashboard.manageProducts"),
    },
    {
      title: t("adminDashboard.categories"),
      description: t("adminDashboard.categoriesDescription"),
      icon: "categories",
      href: "/admin/categories",
      label: t("adminDashboard.manageCategories"),
    },
    {
      title: t("adminDashboard.orders"),
      description: t("adminDashboard.ordersDescription"),
      icon: "orders",
      href: "/admin/orders",
      label: t("adminDashboard.manageOrders"),
    },
    {
      title: t("adminDashboard.payments"),
      description: t("adminDashboard.paymentsDescription"),
      icon: "payments",
      href: "/admin/payments",
      label: t("adminDashboard.managePayments"),
    },
    {
      title: t("adminDashboard.inventory"),
      description: t("adminDashboard.inventoryDescription"),
      icon: "inventory",
      href: "/admin/inventory",
      label: t("adminDashboard.manageInventory"),
    },
    {
      title: t("adminDashboard.members"),
      description: t("adminDashboard.membersDescription"),
      icon: "members",
      href: "/admin/members",
      label: t("adminDashboard.manageMembers"),
    },
    {
      title: t("adminDashboard.appearance"),
      description: t("adminDashboard.appearanceDescription"),
      icon: "appearance",
      href: "/admin/appearance",
      label: t("adminDashboard.manageAppearance"),
    },
  ];

  return (
    <main
      dir={isRTL ? "rtl" : "ltr"}
      className="min-h-screen bg-[var(--theme-background)] px-5 py-10"
    >
      <div className="mx-auto max-w-6xl">
        <PageHeader
          variant="card"
          eyebrow={t("adminDashboard.dashboard")}
          title={store?.name || t("adminDashboard.unknownStore")}
          description={user?.username || user?.email || t("adminDashboard.user")}
          actions={<BackToStoreButton t={t} translationKey="adminDashboard.backToStore" />}
        />

        {error && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}

        <section className="mb-6 grid gap-4 md:grid-cols-3">
          {managementCards.map((card) => (
            <StoreButton variant="custom"
              key={card.href}
              type="button"
              onClick={() => router.push(card.href)}
              className="flex h-[110px] w-full flex-col justify-between rounded-[20px] border border-[var(--theme-border)] bg-white p-4 text-right shadow-[0_10px_35px_rgba(70,45,30,0.05)]"
            >
              <div className="flex min-h-0 items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <h2 className="min-h-6 text-sm font-black text-[var(--theme-primary)]">
                    {card.title}
                  </h2>

                  <p className="mt-1 line-clamp-1 text-xs leading-5 text-[var(--theme-muted)]">
                    {card.description}
                  </p>
                </div>

                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--theme-background)] text-[var(--theme-secondary)]">
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-6 w-6"
    aria-hidden="true"
  >
    {card.icon === "products" ? (
      <><g transform="translate(12 12) scale(1.00) translate(-12 -12)">
        <path d="m3 7 9-4 9 4-9 4-9-4Z" />
        <path d="M3 7v10l9 4 9-4V7" />
        <path d="M12 11v10" />
      </g></>
    ) : card.icon === "categories" ? (
      <><g transform="translate(12 12) scale(1.00) translate(-12 -12)">
        <path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Z" />
        <path d="M3 9h18" />
      </g></>
    ) : card.icon === "orders" ? (
      <><g transform="translate(12 12) scale(0.90) translate(-12 -12)">
        <circle cx="9" cy="20" r="1" />
        <circle cx="18" cy="20" r="1" />
        <path d="M2 3h2l2.5 12.5a2 2 0 0 0 2 1.5h9.8a2 2 0 0 0 2-1.6L22 8H5" />
      </g></>
    ) : card.icon === "inventory" ? (
      <><g transform="translate(12 12) scale(1.00) translate(-12 -12)">
        <path d="m3 10 9-7 9 7" />
        <path d="M5 9v12h14V9" />
        <path d="M9 21v-7h6v7" />
        <path d="M8 11h.01M16 11h.01" />
      </g></>
    ) : card.icon === "members" ? (
      <g transform="translate(12 12) scale(0.95) translate(-12 -12)">
        <circle cx="9" cy="8" r="3.5" />
        <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
        <path d="M16 5.5a3.5 3.5 0 0 1 0 6.8M18 14a5.5 5.5 0 0 1 3.5 5" />
      </g>    ) : card.icon === "payments" ? (
      <g transform="translate(12 12) scale(0.95) translate(-12 -12)">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 10h18M7 15h4" />
      </g>
    ) : card.icon === "appearance" ? (
      <><g transform="translate(12 12) scale(1.00) translate(-12 -12)">
        <path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 1.7-4.3 1.5 1.5 0 0 1 1.1-2.7H19a2 2 0 0 0 2-2A9 9 0 0 0 12 3Z" />
        <circle cx="7.5" cy="10" r="1" />
        <circle cx="11" cy="6.5" r="1" />
        <circle cx="16" cy="8" r="1" />
      </g></>
    ) : null}
  </svg>
</span>
              </div>

              <p className="mt-auto pt-2 text-xs font-bold text-[var(--theme-secondary)]">
                {card.label}
              </p>
            </StoreButton>
          ))}
        </section>

        <section className="mb-6 rounded-[28px] border border-[var(--theme-border)] bg-white p-7 shadow-[0_10px_35px_rgba(70,45,30,0.06)]">
          <div className="mb-6">
            <h2 className="text-xl font-black text-[var(--theme-primary)]">
              {t("adminDashboard.storeManagement")}
            </h2>

            <p className="mt-1 text-sm text-[var(--theme-muted)]">
              {t("adminDashboard.storeManagementDescription")}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <span
              className={`rounded-full px-4 py-2 text-sm font-bold ${
                store?.is_active
                  ? "bg-green-50 text-green-700"
                  : "bg-red-50 text-red-700"
              }`}
            >
              {store?.is_active
                ? t("adminDashboard.active")
                : t("adminDashboard.inactive")}
            </span>

            <span className="rounded-full bg-[var(--theme-background)] px-4 py-2 text-sm font-semibold text-[var(--theme-muted)]">
              {t("adminDashboard.storeId")}: {storeId}
            </span>

            {store?.slug && (
              <span className="rounded-full bg-[var(--theme-background)] px-4 py-2 text-sm font-semibold text-[var(--theme-muted)]">
                slug: {store.slug}
              </span>
            )}
          </div>
        </section>

        <section className="rounded-[28px] border border-[var(--theme-border)] bg-white p-7 shadow-[0_10px_35px_rgba(70,45,30,0.06)]">
          <div className="mb-6">
            <h2 className="text-xl font-black text-[var(--theme-primary)]">
              {t("adminDashboard.settings")}
            </h2>

            <p className="mt-1 text-sm text-[var(--theme-muted)]">
              {t("adminDashboard.settingsDescription")}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="store-name"
                className="mb-2 block text-sm font-semibold text-[var(--theme-foreground)]"
              >
                {t("adminDashboard.storeName")}
              </label>

              <input
                id="store-name"
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                required
                maxLength={150}
                className="w-full rounded-xl border border-[var(--theme-border)] px-4 py-3 text-sm outline-none focus:border-[var(--theme-secondary)]"
              />
            </div>

            <div>
              <label
                htmlFor="store-description"
                className="mb-2 block text-sm font-semibold text-[var(--theme-foreground)]"
              >
                {t("adminDashboard.description")}
              </label>

              <textarea
                id="store-description"
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                rows={5}
                className="w-full resize-y rounded-xl border border-[var(--theme-border)] px-4 py-3 text-sm outline-none focus:border-[var(--theme-secondary)]"
              />
            </div>

            <label className="flex items-center gap-3 text-sm font-semibold text-[var(--theme-foreground)]">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    is_active: event.target.checked,
                  }))
                }
              />

              {t("adminDashboard.activeStore")}
            </label>

            {saved && (
              <p className="text-sm font-semibold text-green-700">
                {t("adminDashboard.saved")}
              </p>
            )}

            <StoreButton variant="custom"
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[var(--theme-primary)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--theme-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? t("adminDashboard.saving")
                : t("adminDashboard.saveChanges")}
            </StoreButton>
          </form>
        </section>
      </div>
    </main>
  );
}
