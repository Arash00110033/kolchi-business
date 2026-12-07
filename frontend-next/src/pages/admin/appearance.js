import StoreButton from "@/components/common/StoreButton";
import { useState } from "react";
import { useRouter } from "next/router";
import { useTheme } from "@/theme/ThemeProvider";
import { useI18n } from "@/i18n";
import { getLocalizedErrorMessage } from "@/utils/errorMessage";
import { useStore } from "@/context/StoreContext";
import authService from "@/services/auth.service";
import adminService from "@/services/admin.service";
import { DEFAULT_THEME } from "@/theme/tokens";
import { createThemeOverrides, normalizeTheme, resolveTheme } from "@/theme/resolver";
import { PAGES, DEVICES, HIGHLIGHT_MAP, COLOR_FIELDS } from '@/components/admin/appearance/config';
import { THEME_PRESETS } from "@/theme/presets";
import Preview from "@/components/admin/appearance/Preview";
import useAppearanceEditor from "@/components/admin/appearance/hooks/useAppearanceEditor";
import PresetSelector from "@/components/admin/appearance/PresetSelector";
import StoreSettings from "@/components/admin/appearance/StoreSettings";
import DesignSettings from "@/components/admin/appearance/DesignSettings";










function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function Section({ title, description, children }) {
  return (
    <section className="mb-4 rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-surface)] p-4 shadow-sm">
      <h3 className="font-bold">{title}</h3>
      {description && (
        <p className="mt-1 text-[11px] leading-5 text-[var(--theme-muted)]">
          {description}
        </p>
      )}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Choice({ active, title, description, onClick, children }) {
  return (
    <StoreButton variant="custom"
      type="button"
      onClick={onClick}
      className={`w-full rounded-xl border p-3 text-right transition ${
        active
          ? "border-[var(--theme-primary)] bg-[var(--theme-primary)]/5 ring-2 ring-[var(--theme-primary)]/15"
          : "border-[var(--theme-border)] hover:bg-[var(--theme-background)]"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold">{title}</span>
        {active && (
          <span className="rounded-full bg-[var(--theme-primary)] px-2 py-0.5 text-[10px] font-bold text-white">
            انتخاب شد
          </span>
        )}
      </div>

      {description && (
        <div className="mt-1 text-[11px] text-[var(--theme-muted)]">
          {description}
        </div>
      )}

      {children}
    </StoreButton>
  );
}

export default function Appearance() {
  const { t } = useI18n();
  const router = useRouter();
  const { theme: liveTheme, setTheme } = useTheme();
  const { storeId, storeConfig } = useStore();

  const editor = useAppearanceEditor({
    liveTheme,
    DEFAULT_THEME,

    clone,
    normalizeTheme,
  });

  const {
    draftTheme,
    setDraftTheme,
    storeName,
    setStoreName,
    slogan,
    setSlogan,
    page,
    setPage,
    device,
    setDevice,
    panel,
    setPanel,
    history,
    future,
    presetName,
    setPresetName,
    activeHighlight,
    setActiveHighlight,
    theme,
    snapshot,
    updateTheme,
    changeColor,
    changeShape,
    changeComponent,
    changeTypography,
    changeWidth,
    undo,
    redo,
    applyPreset,
    reset,
  } = editor;

  function showHighlight(key) {
    setActiveHighlight(key);

    window.setTimeout(() => {
      setActiveHighlight((current) =>
        current === key ? null : current
      );
    }, 2200);
  }
  async function confirmDesign() {
    if (!storeId) {
      window.alert("شناسه فروشگاه مشخص نیست.");
      return;
    }

    const accessToken = authService.getStoredAccessToken();

    if (!accessToken) {
      window.alert("نشست کاربر معتبر نیست. دوباره وارد شوید.");
      return;
    }

    const selectedPreset = THEME_PRESETS[editor.presetName]
      ? editor.presetName
      : null;

    const targetPreset =
      selectedPreset || storeConfig?.theme_preset || "modern";

    const baseTheme = resolveTheme({
      presetName: targetPreset,
      overrides: {},
    });

    const themeOverrides = createThemeOverrides(
      baseTheme,
      editor.draftTheme
    );

    try {
      const savedStore = await adminService.updateStore(
        storeId,
        {
          theme_preset: targetPreset,
          theme_overrides: themeOverrides,
        },
        accessToken
      );

      const savedTheme = resolveTheme({
        presetName: savedStore?.theme_preset || targetPreset,
        overrides: savedStore?.theme_overrides || themeOverrides,
      });

      setTheme(savedTheme);
      window.alert(t("adminDashboard.saved"));
    } catch (error) {
      console.error("Appearance save failed:", error);
      setError(
        getLocalizedErrorMessage(
          error,
          t,
          "adminDashboard.saveError"
        )
      );
    }
  }

  return (
    <main className="appearance-page min-h-screen bg-[var(--theme-background)] text-[var(--theme-foreground)]">
      <header className="sticky top-0 z-30 border-b border-[var(--theme-border)] bg-[var(--theme-surface)]/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-[var(--theme-max-width)] items-center justify-between gap-3">
          <div className="flex flex-col items-start gap-3">
            <p className="text-xs font-bold tracking-widest text-[var(--theme-muted)]">
              مدیریت فروشگاه
            </p>
            <StoreButton href="/admin">
              بازگشت به مدیریت
            </StoreButton>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black">
                طراحی بصری فروشگاه
              </h1>
              <span className="rounded-full border px-2.5 py-1 text-[10px] font-black tracking-wide" style={{ borderColor: "var(--theme-secondary)", color: "var(--theme-secondary)", backgroundColor: "var(--theme-surface-muted)" }}>
                <span>پیش‌نویس</span>
              </span>
            </div>
            <p className="text-[11px] text-[var(--theme-muted)]">
              تغییرات فقط در پیش‌نمایش هستند و هنوز روی فروشگاه اصلی اعمال نشده‌اند.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StoreButton variant="custom"
              type="button"
              onClick={undo}
              disabled={!history.length}
              title="بازگردانی به آخرین تغییر"
              className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
            >
              ↶
            </StoreButton>

            <StoreButton variant="custom"
              type="button"
              onClick={redo}
              disabled={!future.length}
              title="اعمال مجدد تغییرات"
              className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
            >
              ↷
            </StoreButton>

            <StoreButton variant="custom"
              type="button"
              onClick={reset}
              className="rounded-lg border px-3 py-2 text-sm"
            >
              بازگردانی
            </StoreButton>

            <StoreButton variant="custom"
              type="button"
              onClick={confirmDesign}
              className="rounded-lg bg-[var(--theme-primary)] px-4 py-2 text-sm font-bold text-white"
            >
              تأیید طراحی
            </StoreButton>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[var(--theme-max-width)] grid-cols-1 gap-4 p-4 lg:grid-cols-[220px_minmax(0,1fr)_330px]">
        {/* LEFT TOOLS */}
        <aside className="order-2 lg:order-1">
          <div className="sticky top-28 rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-surface)] p-3">
            <div className="mb-3 text-xs font-bold text-[var(--theme-muted)]">
              ابزارهای طراحی
            </div>

            {[
              ["design", "🎨 ظاهر"],
              ["store", "🏪 فروشگاه"],
      ["presets", "🧩 قالب‌ها"],
            ].map(([id, title]) => (
              <StoreButton variant="custom"
                key={id}
                type="button"
                onClick={() => setPanel(id)}
                className={`mb-2 w-full rounded-xl px-3 py-3 text-right text-sm font-bold ${
                  panel === id
                    ? "bg-[var(--theme-primary)] text-white"
                    : "hover:bg-[var(--theme-background)]"
                }`}
              >
                {title}
              </StoreButton>
            ))}

            <div className="my-4 border-t border-[var(--theme-border)]" />

            <div className="text-[11px] leading-6 text-[var(--theme-muted)]">
              این صفحه یک آزمایشگاه طراحی است. تغییرات تا زمان انتشار
              روی فروشگاه اصلی اعمال نمی‌شوند.
            </div>
          </div>
        </aside>

        {/* PREVIEW */}
        <section className="order-1 min-w-0 lg:order-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-surface)] p-3">
            <div>
              <div className="text-xs text-[var(--theme-muted)]">
            پیش‌نمایش
              </div>

              <div className="mt-1 flex flex-wrap gap-2">
                {Object.entries(PAGES).map(([id, title]) => (
                  <StoreButton variant="custom"
                    key={id}
                    type="button"
                    onClick={() => setPage(id)}
                    className={`rounded-lg px-4 py-2 text-sm font-bold ${
                      page === id
                        ? "bg-[var(--theme-primary)] text-white"
                        : "border border-[var(--theme-border)]"
                    }`}
                  >
                    {title}
                  </StoreButton>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 text-xs text-[var(--theme-muted)]">
                اندازه نمایش
              </div>

              <div className="inline-flex flex-wrap gap-3 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-background)] p-3">
                {Object.entries(DEVICES).map(([id]) => (
                  <StoreButton
                    variant="custom"
                    key={id}
                    type="button"
                    title={id === "desktop" ? "کامپیوتر" : id === "tablet" ? "تبلت" : "گوشی"}
                    onClick={() => setDevice(id)}
                    className="group flex min-w-[116px] flex-col items-center justify-center gap-2 rounded-2xl border px-5 py-4 text-sm font-semibold transition-[background-color,border-color,color,box-shadow] duration-200 ease-out hover:!translate-y-0 hover:!rounded-2xl hover:shadow-md focus-visible:!rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-primary)] focus-visible:ring-offset-2"
                    style={{
                      minHeight: "112px",
                      minWidth: "116px",
                      borderRadius: "18px",
                      borderColor: device === id ? "var(--theme-primary)" : "var(--theme-border)",
                      backgroundColor: device === id ? "var(--theme-surface-muted)" : "var(--theme-surface)",
                      color: device === id ? "var(--theme-primary)" : "var(--theme-muted)",
                      boxShadow: device === id ? "0 0 0 1px var(--theme-primary)" : "none",
                    }}
                  >
                    <span
                      className="flex h-12 w-12 items-center justify-center rounded-2xl transition-colors duration-200"
                      style={{
                        backgroundColor: device === id ? "var(--theme-primary)" : "var(--theme-background)",
                        color: device === id ? "#fff" : "var(--theme-muted)",
                      }}
                    >
                      <svg viewBox="0 0 24 24" width="27" height="27" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        {id === "desktop" ? (
                          <>
                            <rect x="2.5" y="3.5" width="19" height="13.5" rx="2" />
                            <path d="M8 21h8M12 17v4" />
                          </>
                        ) : id === "tablet" ? (
                          <>
                            <rect x="4.5" y="2" width="15" height="20" rx="2.5" />
                            <path d="M11 18.5h2" />
                          </>
                        ) : (
                          <>
                            <rect x="7" y="2" width="10" height="20" rx="2.5" />
                            <path d="M11 18.5h2" />
                          </>
                        )}
                      </svg>
                    </span>
                    <span>{id === "desktop" ? "کامپیوتر" : id === "tablet" ? "تبلت" : "گوشی"}</span>
                    <span className="text-[11px] font-normal opacity-75">
                      {id === "desktop" ? "نمایشگر بزرگ" : id === "tablet" ? "نمایشگر متوسط" : "نمایشگر کوچک"}
                    </span>
                  </StoreButton>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-[var(--theme-radius-large)] border border-[var(--theme-border)]">
            <Preview
              theme={theme}
              storeName={storeName}
              slogan={slogan}
              page={page}
              device={device}
              activeHighlight={activeHighlight}
            />
          </div>
        </section>

        {/* SETTINGS */}
        <aside className="order-3">
                    {panel === "store" && (
            <StoreSettings
              Section={Section}
              Choice={Choice}
              storeName={storeName}
              setStoreName={setStoreName}
              slogan={slogan}
              setSlogan={setSlogan}
              theme={theme}
              changeWidth={changeWidth}
              changeTypography={changeTypography}
            />
          )}
          {panel === "design" && (
            <DesignSettings
              Section={Section}
              Choice={Choice}
              COLOR_FIELDS={COLOR_FIELDS}
              theme={theme}
              changeColor={changeColor}
              changeShape={changeShape}
              changeComponent={changeComponent}
              showHighlight={showHighlight}
            />
          )}
          {panel === "presets" && (
            <PresetSelector
              Section={Section}
              Choice={Choice}
              PRESETS={THEME_PRESETS}
              presetName={presetName}
              applyPreset={applyPreset}
              setPresetName={setPresetName}
            />
          )}
        </aside>
      </div>
    </main>
  );
}
