import StoreButton from "@/components/common/StoreButton";
import { useStore } from "@/context/StoreContext";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";

import useAuth from "@/hooks/useAuth";
import { useI18n } from "@/i18n";
import adminService from "@/services/admin.service";
import authService from "@/services/auth.service";

function getPayments(data) {
  if (Array.isArray(data)) {
    return data;
  }

  return data?.results || [];
}

function formatPrice(value) {
  if (value === null || value === undefined) {
    return "-";
  }

  return Number(value).toLocaleString("fa-IR");
}

function formatDate(value) {
  if (!value) {
    return "-";
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "-"
    : date.toLocaleString("fa-IR");
}

function displayReference(value) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  if (typeof value === "object") {
    return value.id ?? value.username ?? value.email ?? value.name ?? "-";
  }

  return String(value);
}

function InfoItem({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-[var(--theme-muted)]">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-[var(--theme-primary)]">
        {displayReference(value)}
      </p>
    </div>
  );
}

export default function AdminPaymentsPage() {
  const { storeId } = useStore();
  const router = useRouter();
  const { loading: authLoading, isAuthenticated } = useAuth();
  const { t, isRTL } = useI18n();

  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState([]);
  const [expandedPaymentId, setExpandedPaymentId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    if (!storeId) {
      return;
    }

    let active = true;

    async function loadPayments() {
      const token = authService.getStoredAccessToken();

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        setLoading(true);
        setError("");

        const data = await adminService.getPayments(storeId, token);

        if (active) {
          setPayments(getPayments(data));
        }
      } catch (requestError) {
        if (!active) {
          return;
        }

        if (requestError?.status === 401) {
          router.replace("/login");
          return;
        }

        setError(t("adminDashboard.paymentLoadError"));
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadPayments();

    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, storeId]);

  return (
    <main
      dir={isRTL ? "rtl" : "ltr"}
      className="min-h-screen bg-[var(--theme-background)] px-5 py-10"
    >
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 rounded-[var(--theme-radius-large)] border border-[var(--theme-border)] bg-[var(--theme-surface)] p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <StoreButton href="/admin">
                {t("adminOrders.backToManagement")}
              </StoreButton>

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
                  {payments.length}
                </div>
                <div
                  className="mt-1 text-xs"
                  style={{ color: "var(--theme-muted)" }}
                >
                  {t("adminDashboard.paymentCount")}
                </div>
              </div>
            </div>

            <h1 className="text-3xl font-black text-[var(--theme-primary)]">
              {t("adminDashboard.paymentPageTitle")}
            </h1>
          </div>
        </header>

        {error && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}

        <section className="rounded-[var(--theme-radius-large)] border border-[var(--theme-border)] bg-[var(--theme-surface)] p-5 sm:p-7">
          <h2 className="mb-5 text-xl font-black text-[var(--theme-primary)]">
            {t("adminDashboard.paymentPageTitle")}
          </h2>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--theme-border)] border-t-[var(--theme-primary)]" />
            </div>
          ) : payments.length === 0 ? (
            <p className="rounded-2xl bg-[var(--theme-background)] p-5 text-sm text-[var(--theme-muted)]">
              {t("adminDashboard.paymentEmpty")}
            </p>
          ) : (
            <div className="space-y-4">
              {payments.map((payment) => {
                const attempts = Array.isArray(payment.attempts)
                  ? payment.attempts
                  : [];

                const expanded = expandedPaymentId === payment.id;

                return (
                  <article
                    key={payment.id}
                    className="rounded-2xl border border-[var(--theme-border)] p-5"
                  >
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-black text-[var(--theme-primary)]">
                            {t("adminDashboard.paymentOrder")}: #
                            {displayReference(payment.order)}
                          </p>
                          <p className="mt-1 text-xs text-[var(--theme-muted)]">
                            {formatDate(payment.created_at)}
                          </p>
                        </div>

                        <span className="rounded-full bg-[var(--theme-background)] px-3 py-2 text-xs font-semibold text-[var(--theme-muted)]">
                          {displayReference(payment.status)}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <InfoItem
                          label={t("adminDashboard.paymentAmount")}
                          value={`${formatPrice(payment.amount)}`}
                        />
                        <InfoItem
                          label={t("adminDashboard.paymentUser")}
                          value={payment.user}
                        />
                        <InfoItem
                          label={t("adminDashboard.paymentMethod")}
                          value={payment.method}
                        />
                        <InfoItem
                          label={t("adminDashboard.paymentTransactionId")}
                          value={payment.transaction_id}
                        />
                        <InfoItem
                          label={t("adminDashboard.paymentUpdatedAt")}
                          value={formatDate(payment.updated_at)}
                        />
                        <InfoItem
                          label={t("adminDashboard.paymentAttempts")}
                          value={attempts.length}
                        />
                      </div>

                      <div className="border-t border-[var(--theme-border)] pt-3">
                        <StoreButton
                          variant="custom"
                          type="button"
                          onClick={() =>
                            setExpandedPaymentId(
                              expanded ? null : payment.id
                            )
                          }
                        >
                          {t("adminDashboard.paymentAttemptHistory")}
                          {" "}
                          ({attempts.length})
                          {" "}
                          {expanded ? "−" : "+"}
                        </StoreButton>
                      </div>

                      {expanded && (
                        <div className="space-y-3 rounded-xl bg-[var(--theme-background)] p-4">
                          {attempts.length === 0 ? (
                            <p className="text-sm text-[var(--theme-muted)]">
                              {t("adminDashboard.paymentAttemptsEmpty")}
                            </p>
                          ) : (
                            attempts.map((attempt) => (
                              <div
                                key={attempt.id}
                                className="rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface)] p-4"
                              >
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                  <InfoItem
                                    label={t("adminDashboard.paymentGateway")}
                                    value={attempt.gateway}
                                  />
                                  <InfoItem
                                    label={t("adminDashboard.paymentAttemptAmount")}
                                    value={formatPrice(attempt.amount)}
                                  />
                                  <InfoItem
                                    label={t("adminDashboard.paymentAttemptStatus")}
                                    value={attempt.status}
                                  />
                                  <InfoItem
                                    label={t("adminDashboard.paymentProviderReference")}
                                    value={attempt.provider_reference}
                                  />
                                  <InfoItem
                                    label={t("adminDashboard.paymentFailureReason")}
                                    value={attempt.failure_reason}
                                  />
                                  <InfoItem
                                    label={t("adminDashboard.paymentCompletedAt")}
                                    value={formatDate(attempt.completed_at)}
                                  />
                                  <InfoItem
                                    label={t("adminDashboard.paymentCreatedAt")}
                                    value={formatDate(attempt.created_at)}
                                  />
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}