import { useEffect, useState } from "react";
import StoreButton from "@/components/common/StoreButton";
import { useToast } from "@/context/ToastContext";

const ICONS = {
  success: "✓",
  error: "!",
  warning: "!",
  info: "i",
};

const TONES = {
  success: {
    icon: "text-emerald-300",
    glow: "bg-emerald-300/10",
    line: "bg-emerald-300/40",
  },
  error: {
    icon: "text-rose-300",
    glow: "bg-rose-300/10",
    line: "bg-rose-300/40",
  },
  warning: {
    icon: "text-amber-300",
    glow: "bg-amber-300/10",
    line: "bg-amber-300/40",
  },
  info: {
    icon: "text-sky-300",
    glow: "bg-sky-300/10",
    line: "bg-sky-300/40",
  },
};

function ToastItem({ toast, onRemove }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setVisible(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const close = () => {
    setVisible(false);
    window.setTimeout(() => onRemove(toast.id), 280);
  };

  const tone = TONES[toast.type] || TONES.info;

  return (
    <div
      className={[
        "pointer-events-auto relative w-[min(410px,calc(100vw-1.5rem))]",
        "overflow-hidden rounded-[22px]",
        "border border-white/[0.11]",
        "bg-white/[0.065]",
        "shadow-[0_20px_70px_rgba(0,0,0,.20),0_2px_12px_rgba(0,0,0,.10),inset_0_1px_0_rgba(255,255,255,.12)]",
        "backdrop-blur-[28px]",
        "transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)]",
        visible
          ? "translate-y-0 scale-100 opacity-100 blur-0"
          : "translate-y-2 scale-[.985] opacity-0 blur-[3px]",
      ].join(" ")}
      dir="rtl"
    >
      <div
        className={[
          "pointer-events-none absolute -right-12 -top-12 h-28 w-28 rounded-full blur-3xl",
          tone.glow,
        ].join(" ")}
      />

      <div className="relative px-4 py-3.5 sm:px-4.5">
        <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-l from-transparent via-white/[0.18] to-transparent" />

        <div className="flex items-center gap-3">
          <div
            className={[
              "flex h-9 w-9 shrink-0 items-center justify-center",
              "rounded-[13px] border border-white/[0.10]",
              "bg-white/[0.055]",
              "shadow-[inset_0_1px_0_rgba(255,255,255,.10)]",
              "text-[13px] font-semibold",
              tone.icon,
            ].join(" ")}
          >
            {ICONS[toast.type] || ICONS.info}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold tracking-[-0.01em] text-white/90">
              {toast.title}
            </p>

            {toast.message ? (
              <p className="mt-0.5 line-clamp-2 text-[11px] leading-5 text-white/48">
                {toast.message}
              </p>
            ) : null}
          </div>

          <StoreButton
            type="button"
            onClick={close}
            variant="icon"
            className="h-7 w-7 shrink-0 text-base leading-none text-white/30 hover:bg-white/[0.07] hover:text-white/75"
            aria-label="بستن"
          >
            ×
          </StoreButton>
        </div>
      </div>

      {toast.duration > 0 ? (
        <div className="absolute inset-x-0 bottom-0 h-px bg-white/[0.045]">
          <div
            className={["h-full origin-right", tone.line].join(" ")}
            style={{
              animation: `kolchi-toast-progress ${toast.duration}ms linear forwards`,
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

export default function PremiumToast() {
  const { toasts, removeToast } = useToast();

  return (
    <>
      <style jsx global>{`
        @keyframes kolchi-toast-progress {
          from {
            transform: scaleX(1);
            opacity: 0.85;
          }
          to {
            transform: scaleX(0);
            opacity: 0.15;
          }
        }
      `}</style>

      <div className="pointer-events-none fixed inset-x-0 top-4 z-[9999] flex justify-center px-3 sm:justify-end sm:px-5">
        <div className="flex w-full max-w-[410px] flex-col gap-2.5">
          {toasts.map((toast) => (
            <ToastItem
              key={toast.id}
              toast={toast}
              onRemove={removeToast}
            />
          ))}
        </div>
      </div>
    </>
  );
}