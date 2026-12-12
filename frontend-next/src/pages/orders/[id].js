import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import BackToStoreButton from "@/components/common/BackToStoreButton";
import StoreButton from "@/components/common/StoreButton";

import useAuth from "@/hooks/useAuth";
import authService from "@/services/auth.service";
import orderService from "@/services/order.service";
import paymentService from "@/services/payment.service";
import { useI18n } from "@/i18n";
import { getLocalizedErrorMessage } from "@/utils/errorMessage";

const STATUS_KEYS = {
  pending: "pending",
  confirmed: "confirmed",
  paid: "paid",
  shipped: "shipped",
  delivered: "delivered",
  cancelled: "cancelled",
};

const TRACKING_STEPS = [
  {
    status: "pending",
    labelKey: "pending",
    icon: "bag",
  },
  {
    status: "confirmed",
    labelKey: "confirmed",
    icon: "check",
  },
  {
    status: "paid",
    labelKey: "paid",
    icon: "card",
  },
  {
    status: "shipped",
    labelKey: "shipped",
    icon: "truck",
  },
  {
    status: "delivered",
    labelKey: "delivered",
    icon: "package",
  },
];

function TrackingIcon({ name, className = "h-6 w-6" }) {
  const common = {
    className,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  switch (name) {
    case "bag":
      return <svg {...common}><path d="M5 8h14l1 12H4L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></svg>;
    case "check":
      return <svg {...common}><path d="m5 12 4 4L19 6" /></svg>;
    case "card":
      return <svg {...common}><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M3 10h18M7 15h4" /></svg>;
    case "truck":
      return <svg {...common}><path d="M3 6h11v12H3z" /><path d="M14 10h4l3 4v4h-7" /><circle cx="7.5" cy="18" r="1.8" /><circle cx="17.5" cy="18" r="1.8" /></svg>;
    case "package":
      return <svg {...common}><path d="m3 7 9-4 9 4-9 5-9-5Z" /><path d="M3 7v10l9 4 9-4V7M12 12v9" /></svg>;
    default:
      return null;
  }
}
const TRACKING_INDEX = {
  pending: 0,
  confirmed: 1,
  paid: 2,
  shipped: 3,
  delivered: 4,
};

export default function OrderDetailPage() {
  const { t, isRTL, locale } = useI18n();
  const router = useRouter();
  const { loading: authLoading, isAuthenticated } = useAuth();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [paymentResult, setPaymentResult] = useState("");

  useEffect(() => {
    if (authLoading || !router.isReady) return;

    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    async function loadOrder() {
      const token = authService.getStoredAccessToken();

      if (!token || !router.query.id) {
        setLoading(false);
        return;
      }

      try {
        setError("");

        const data = await orderService.getOrder(
          token,
          router.query.id
        );

        setOrder(data);
        const resultValue = router.query.payment_result;
        const result = Array.isArray(resultValue)
          ? resultValue[0]
          : resultValue;

        if (["success", "failed", "error"].includes(result)) {
          if (result === "success") {
            setPaymentResult(
              data.status === "paid" ? "success" : "pending"
            );
          } else {
            setPaymentResult(result);
          }

          router.replace(
            {
              pathname: router.pathname,
              query: { id: router.query.id },
            },
            undefined,
            { shallow: true }
          );
        }
      } catch (err) {
        setError(t("orders.fetchError"));
      } finally {
        setLoading(false);
      }
    }

    loadOrder();
  }, [
    authLoading,
    isAuthenticated,
    router.isReady,
    router.query.id,
  ]);

  if (authLoading || loading) {
    return (
      <main
        dir={isRTL ? "rtl" : "ltr"}
        className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12"
      >
        <p className="text-[var(--theme-muted)]">
          {t("orderDetail.loading")}
        </p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main
        dir={isRTL ? "rtl" : "ltr"}
        className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12"
      >
        <div className="rounded-[var(--theme-radius-large)] border border-[var(--theme-border)] bg-[var(--theme-surface)] p-8 text-center shadow-sm">
          <h1 className="mb-3 text-2xl font-black text-[var(--theme-primary)]">
            {t("orderDetail.title")}
          </h1>

          <p className="mb-6 text-[var(--theme-muted)]">
            {t("orderDetail.loginMessage")}
          </p>

          <StoreButton href="/login">
            {t("orderDetail.login")}
          </StoreButton>
        </div>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main
        dir={isRTL ? "rtl" : "ltr"}
        className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12"
      >
        <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center">
          <p className="font-semibold text-red-700">
            {error || t("orderNotFound")}
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <StoreButton href="/orders">
              {t("orderDetail.backToOrders")}
            </StoreButton>

            <BackToStoreButton t={t} translationKey="orderDetail.continueShopping" />
          </div>
        </div>
      </main>
    );
  }

  const statusKey = order.status ? `orders.status.${order.status}` : "";
  const translatedStatus = statusKey ? t(statusKey) : "";

  const statusLabel =
    translatedStatus && translatedStatus !== statusKey
      ? translatedStatus
      : order.status || t("orders.unknownStatus");

  const items = order.items || [];

  const totalQuantity = items.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0
  );

  const handlePayment = async () => {
    if (!order || paymentLoading) return;

    try {
      setPaymentLoading(true);
      setPaymentError("");

      const token = authService.getStoredAccessToken();

      if (!token) {
        setPaymentError(
          t("orderDetail.paymentLoginRequired")
        );
        return;
      }

      const payment = await paymentService.startPayment(
        token,
        order.id
      );

      if (!payment?.redirect_url) {
        setPaymentError(
          t("orderDetail.paymentRedirectMissing")
        );
        return;
      }

      window.location.assign(payment.redirect_url);
    } catch (err) {
      setPaymentError(
        getLocalizedErrorMessage(err, t, "orders.paymentFailed")
      );
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!order || cancelLoading) return;

    const confirmed = window.confirm(
      t("orderDetail.cancelConfirm")
    );

    if (!confirmed) return;

    try {
      setCancelLoading(true);
      setCancelError("");

      const token = authService.getStoredAccessToken();

      await orderService.cancelOrder(
        token,
        order.id
      );

      const data = await orderService.getOrder(
        token,
        order.id
      );

      setOrder(data);
    } catch (err) {
      setCancelError(
        getLocalizedErrorMessage(
          err,
          t,
          "orders.cancelFailed"
        )
      );
    } finally {
      setCancelLoading(false);
    }
  };
  const trackingIndex =
    TRACKING_INDEX[order.status] ?? -1;

  const isCancelled = order.status === "cancelled";

  const progressPercent =
    trackingIndex >= 0
      ? (trackingIndex / (TRACKING_STEPS.length - 1)) * 100
      : 0;

  return (
    <main
      dir={isRTL ? "rtl" : "ltr"}
      className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12"
    >
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <StoreButton href="/orders" variant="secondary">
          {t("orderDetail.backToOrders")}
        </StoreButton>

      </div>

      <div className="overflow-hidden rounded-[2rem] border border-[var(--theme-border)] bg-white shadow-[0_24px_80px_rgba(42,31,24,0.10)]">
        {/* Order Header */}
        <div className="border-b border-[var(--theme-border)] bg-gradient-to-l from-[var(--theme-surface)] via-white to-[var(--theme-surface)] p-6 sm:p-9">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-[var(--theme-muted)]">
                {t("orderDetail.registered")}
              </p>

              <h1 className="mt-1 text-2xl font-black text-[var(--theme-primary)]">
                {t("orderDetail.orderNumber").replace("{id}", order.id)}
              </h1>

              <p className="mt-2 text-sm text-[var(--theme-muted)]">
                {order.created_at
                  ? new Date(order.created_at).toLocaleString(
                      "fa-IR"
                    )
                  : t("orders.unknownDate")}
              </p>
            </div>

            <span className="w-fit rounded-full border border-[var(--theme-border)] bg-white px-5 py-2.5 text-sm font-bold text-[var(--theme-secondary)] shadow-sm">
              {statusLabel}
            </span>
          </div>
        </div>

        {/* Order Tracking */}
        <div className="border-b border-[var(--theme-border)] bg-gradient-to-b from-[var(--theme-surface)] via-white to-white p-5 sm:p-9">
          <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-black tracking-tight text-[var(--theme-primary)]">
                {t("orderDetail.tracking")}
              </h2>
              <p className="mt-2 text-sm leading-6 text-[var(--theme-muted)]">
                {t("orderDetail.statusDescription")}
              </p>
            </div>
            <span className="w-fit rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800">
              {`${Math.round(progressPercent)}%`}
            </span>
          </div>

          {isCancelled ? (
            <div className="rounded-3xl border border-red-200 bg-gradient-to-l from-red-50 to-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-2xl font-bold text-red-600">
                  ×
                </span>
                <div>
                  <p className="font-black text-red-700">
                    {t("orderDetail.cancelled")}
                  </p>
                  <p className="mt-1 text-sm leading-6 text-red-600">
                    {t("orderDetail.notShipped")}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="overflow-hidden rounded-3xl border border-[var(--theme-border)] bg-white p-4 shadow-[0_12px_40px_rgba(30,25,15,0.06)] sm:p-7">
                <div className="overflow-x-auto pb-2">
                  <div className="relative min-w-[540px] sm:min-w-0">
                    <div className="absolute left-[10%] right-[10%] top-7 h-1.5 rounded-full bg-stone-100" />
                    <div
                      className="absolute right-[10%] top-7 h-1.5 rounded-full bg-gradient-to-l from-amber-400 via-amber-500 to-emerald-500 transition-all duration-700 ease-out"
                      style={{ width: `${progressPercent * 0.8}%` }}
                    />

                    <div className="relative grid grid-cols-5">
                      {TRACKING_STEPS.map((step, index) => {
                        const completed = index < trackingIndex;
                        const active = index === trackingIndex;
                        const reached = index <= trackingIndex;

                        return (
                          <div
                            key={step.status}
                            className="flex min-w-0 flex-col items-center text-center"
                          >
                            <div
                              className={`relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl border-2 transition-all duration-500 ${
                                completed
                                  ? "border-emerald-500 bg-emerald-500 text-white shadow-[0_6px_18px_rgba(16,185,129,0.22)]"
                                  : active
                                    ? "scale-110 border-amber-500 bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-[0_0_0_6px_rgba(245,158,11,0.13),0_8px_22px_rgba(180,120,20,0.22)]"
                                    : "border-stone-200 bg-white text-stone-400"
                              }`}
                            >
                              {completed ? (
                                <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="m5 12 4 4L19 6" />
                                </svg>
                              ) : (
                                <TrackingIcon name={step.icon} className="h-6 w-6" />
                              )}
                            </div>

                            <span
                              className={`mt-4 text-xs font-bold leading-5 sm:text-sm ${
                                reached
                                  ? active
                                    ? "text-amber-700"
                                    : "text-emerald-700"
                                  : "text-stone-400"
                              }`}
                            >
                              {t(`orders.status.${step.labelKey}`)}
                            </span>

                            <span className={`mt-1 text-[10px] font-medium ${
                              active ? "text-amber-600" : "text-stone-400"
                            }`}>
                              {active
                                ? t("orderDetail.currentStatus")
                                : completed
                                  ? "✓"
                                  : `${index + 1}`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-stone-100 pt-4 text-xs text-stone-400">
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    مراحل تکمیل‌شده
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    مرحله فعلی
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-stone-300" />
                    مراحل بعدی
                  </span>
                </div>
              </div>

              <div className="relative overflow-hidden rounded-3xl border border-amber-200/80 bg-gradient-to-l from-[#fff8e9] via-white to-[#fffaf1] p-5 shadow-[0_8px_28px_rgba(160,115,35,0.07)] sm:px-7 sm:py-5">
                <div className="absolute bottom-0 right-0 top-0 w-1 bg-gradient-to-b from-amber-300 to-amber-600" />
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                    <TrackingIcon
                      name={TRACKING_STEPS[Math.max(0, trackingIndex)]?.icon || "bag"}
                      className="h-6 w-6"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[var(--theme-muted)]">
                      {t("orderDetail.currentStatus")}
                    </p>
                    <p className="mt-1 text-lg font-black text-[var(--theme-primary)]">
                      {statusLabel}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-800">
                    {`${Math.max(1, trackingIndex + 1)} / ${TRACKING_STEPS.length}`}
                  </span>
                </div>
                {paymentResult && (
                  <div
                    className={`mt-4 rounded-xl border px-4 py-3 text-sm font-semibold ${
                      paymentResult === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : paymentResult === "pending"
                          ? "border-amber-200 bg-amber-50 text-amber-800"
                          : "border-red-200 bg-red-50 text-red-700"
                    }`}
                    role="status"
                  >
                    {t(
                      `orderDetail.paymentResult${paymentResult.charAt(0).toUpperCase()}${paymentResult.slice(1)}`
                    )}
                  </div>
                )}

              </div>
            </div>
          )}
        </div>
        {/* Shipping Information */}
        <div className="border-b border-[var(--theme-border)] bg-gradient-to-l from-[var(--theme-surface)] via-white to-[var(--theme-surface)] p-6 sm:p-9">
          <h2 className="mb-4 text-lg font-black text-[var(--theme-primary)]">
            {t("orderDetail.shippingInfo")}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface)] p-5 shadow-sm">
              <p className="text-xs font-semibold text-[var(--theme-muted)]">
                {t("orderDetail.phone")}
              </p>

              <p className="mt-2 font-bold text-[var(--theme-primary)]">
                {order.shipping_phone || t("notProvided")}
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface)] p-5 shadow-sm">
              <p className="text-xs font-semibold text-[var(--theme-muted)]">
                {t("orderDetail.address")}
              </p>

              <p className="mt-2 leading-7 font-bold text-[var(--theme-primary)]">
                {order.shipping_address || t("notProvided")}
              </p>
            </div>
          </div>
        </div>

        {/* Order Items */}
        <div className="p-6 sm:p-8">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-lg font-black text-[var(--theme-primary)]">
              {t("orderDetail.products")}
            </h2>

            <span className="text-sm font-semibold text-[var(--theme-muted)]">
              {t("orderDetail.productCount").replace("{count}", totalQuantity.toLocaleString(locale))}
            </span>
          </div>

          {items.length === 0 ? (
            <div className="rounded-2xl bg-[var(--theme-surface)] p-6 text-center text-sm text-[var(--theme-muted)]">
              {t("orderDetail.emptyProducts")}
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-4 rounded-2xl border border-[var(--theme-border)] bg-gradient-to-l from-white to-[var(--theme-surface)] px-5 py-5 shadow-sm transition-shadow duration-300 hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-bold text-[var(--theme-primary)]">
                      {item.product_name}
                    </p>

                    <p className="mt-1 text-sm text-[var(--theme-muted)]">
                      {t("orderDetail.quantity")}{" "}
                      {Number(item.quantity || 0).toLocaleString(
                        "fa-IR"
                      )}
                    </p>

                    <p className="mt-1 text-xs text-[var(--theme-muted)]">
                      {t("orderDetail.unitPrice")}{" "}
                      {Number(
                        item.unit_price || 0
                      ).toLocaleString(locale)}{" "}
                      {t("orderDetail.currency")}
                    </p>
                  </div>

                  <p className="font-black text-[var(--theme-foreground)]">
                    {Number(
                      item.subtotal || 0
                    ).toLocaleString(locale)}{" "}
                    {t("orderDetail.currency")}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Total */}
          <div className="mt-6 flex items-center justify-between rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface)] px-5 py-5">
            <span className="font-semibold text-[var(--theme-muted)]">
              {t("orderDetail.totalAmount")}
            </span>

            <span className="text-2xl font-black text-[var(--theme-primary)]">
              {Number(order.total || 0).toLocaleString(locale)}{" "}
              <span className="text-sm font-medium">
                {t("orderDetail.currency")}
              </span>
            </span>
          </div>

          {/* Order Actions */}
          {(order.status === "pending" ||
            order.status === "confirmed") && (
            <div className="mt-6 border-t border-[var(--theme-border)] pt-6">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  {paymentError && (
                    <p className="mb-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                      {paymentError}
                    </p>
                  )}

                  <StoreButton
                    type="button"
                    onClick={handlePayment}
                    disabled={paymentLoading || cancelLoading}
                    className="w-full"
                  >
                    {paymentLoading
                      ? t("payingOrder")
                      : t("orders.payment")}
                  </StoreButton>
                </div>

                <div>
                  {cancelError && (
                    <p className="mb-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                      {cancelError}
                    </p>
                  )}

                  <StoreButton
                    type="button"
                    onClick={handleCancel}
                    disabled={cancelLoading || paymentLoading}
                    variant="danger"
                    className="w-full"
                  >
                    {cancelLoading
                      ? t("cancellingOrder")
                      : t("orders.cancel")}
                  </StoreButton>
                </div>
              </div>
            </div>
          )}
          {/* Bottom Actions */}
          <div className="mt-6 flex flex-col gap-3 border-t border-[var(--theme-border)] pt-6 sm:flex-row">
            <BackToStoreButton
              t={t}
              translationKey="orderDetail.continueShopping"
              className="flex-1"
            />

            <StoreButton href="/orders" data-button-style="outline" className="flex-1">
              {t("orderDetail.viewAllOrders")}
            </StoreButton>
          </div>
        </div>
      </div>
    </main>
  );
}