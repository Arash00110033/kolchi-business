export default function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  variant = "default",
  statsValue,
  statsLabel,
}) {
  if (variant === "card") {
    return (
      <header className="mb-6 rounded-[28px] border border-[var(--theme-border)] bg-white p-7 shadow-[0_10px_35px_rgba(70,45,30,0.06)]">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-sm font-semibold text-[var(--theme-muted)]">
              {eyebrow}
            </p>
            <h1 className="mt-1 text-3xl font-black text-[var(--theme-primary)]">
              {title}
            </h1>
            {description != null && (
              <p className="mt-2 text-sm text-[var(--theme-muted)]">
                {description}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {statsValue != null && statsLabel != null && (
              <div className="rounded-2xl border border-[var(--theme-border)] px-4 py-2 text-center">
                <div className="text-lg font-bold text-[var(--theme-primary)]">{statsValue}</div>
                <div className="text-xs text-[var(--theme-muted)]">{statsLabel}</div>
              </div>
            )}
            <div className="flex flex-wrap gap-2">{actions}</div>
          </div>
        </div>
      </header>
    );
  }

  const alignment =
    variant === "orders"
      ? "sm:items-end"
      : variant === "cart"
        ? "sm:items-center"
        : "sm:items-start";

  return (
    <header className={`mb-8 flex flex-col gap-5 ${alignment}`}>
      <div>
        <h1 className="text-3xl font-black text-[var(--theme-primary)]">
          {title}
        </h1>
        {description != null && (
          <p className="mt-2 text-sm text-[var(--theme-muted)]">
            {description}
          </p>
        )}
      </div>
      <div className="flex w-full flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
        {statsValue != null && statsLabel != null && (
          <div className="min-w-[88px] rounded-2xl border border-[var(--theme-border)] bg-white px-4 py-2 text-center shadow-sm">
            <div className="text-lg font-black text-[var(--theme-primary)]">{statsValue}</div>
            <div className="text-xs font-medium text-[var(--theme-muted)]">{statsLabel}</div>
          </div>
        )}
      </div>
    </header>
  );
}