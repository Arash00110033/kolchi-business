import { useEffect, useState } from "react";
import Link from "next/link";

import useAuth from "@/hooks/useAuth";
import adminService from "@/services/admin.service";
import authService from "@/services/auth.service";
import LanguageSwitcher from "@/components/i18n/LanguageSwitcher";
import { useI18n } from "@/i18n";
import StoreButton from "@/components/common/StoreButton";

export default function StoreHeader() {
  const { user, loading, isAuthenticated, logout } = useAuth();
  const { t, isRTL } = useI18n();

  const [canAccessAdmin, setCanAccessAdmin] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function checkAdminAccess() {
      if (!isAuthenticated) {
        setCanAccessAdmin(false);
        return;
      }

      const token = authService.getStoredAccessToken();

      if (!token) {
        setCanAccessAdmin(false);
        return;
      }

      try {
        await adminService.getStore(1, token);

        if (mounted) {
          setCanAccessAdmin(true);
        }
      } catch {
        if (mounted) {
          setCanAccessAdmin(false);
        }
      }
    }

    checkAdminAccess();

    return () => {
      mounted = false;
    };
  }, [isAuthenticated]);

  const navButtonClass =
    "min-w-0 min-h-0 px-3.5 py-2 text-sm font-bold";

  return (
    <header
      dir={isRTL ? "rtl" : "ltr"}
      className="mb-6 rounded-[var(--theme-radius-large)] border border-[var(--theme-border)] bg-[var(--theme-surface)] px-4 py-4 shadow-[0_10px_35px_rgba(70,45,30,0.06)] sm:px-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <Link
          href="/"
          className="self-center text-2xl font-black tracking-tight text-[var(--theme-primary)] transition hover:text-[var(--theme-primary-hover)] lg:self-auto"
        >
          Kolchi
        </Link>

        <nav className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
          {typeof window !== "undefined" && window.location.pathname !== "/" && (
            <StoreButton href="/" variant="secondary" className={navButtonClass}>
              {t("common.store")}
            </StoreButton>
          )}

          <StoreButton href="/cart" variant="secondary" className={navButtonClass}>
            {t("common.cart")}
          </StoreButton>

          {isAuthenticated && (
            <>
              <StoreButton href="/wishlist" variant="secondary" className={navButtonClass}>
                {t("common.wishlistLink")}
              </StoreButton>

              <StoreButton href="/orders" variant="secondary" className={navButtonClass}>
                {t("common.orders")}
              </StoreButton>

              {canAccessAdmin && (
                <StoreButton href="/admin" variant="secondary" className={navButtonClass}>
                  {t("common.panel")}
                </StoreButton>
              )}
            </>
          )}
        </nav>

        <div className="flex items-center justify-center gap-2 lg:justify-end">
          <LanguageSwitcher />
          {loading ? (
            <div className="h-9 w-24 animate-pulse rounded-[var(--theme-radius-small)] bg-[var(--theme-border)]" />
          ) : isAuthenticated ? (
            <>
              <span className="hidden max-w-32 truncate rounded-[var(--theme-radius-small)] bg-[var(--theme-background)] px-3 py-2 text-sm font-semibold text-[var(--theme-foreground)] sm:inline">
                {user?.username || user?.email || t("common.user")}
              </span>

              <StoreButton
                type="button"
                onClick={logout}
                className="text-sm font-semibold"
              >
                {t("common.logout")}
              </StoreButton>
            </>
          ) : (
            <>
              <StoreButton
                href="/login"
                data-button-style="outline"
                className="min-w-0 min-h-0 px-3.5 py-2 text-sm font-semibold"
              >
                {t("common.login")}
              </StoreButton>

              <StoreButton
                href="/register"
                className="min-w-0 min-h-0 px-4 py-2 text-sm font-bold"
              >
                {t("auth.register")}
              </StoreButton>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
