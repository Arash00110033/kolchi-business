import StoreButton from "./StoreButton";

export default function BackToStoreButton({
  t,
  translationKey = "auth.backToStore",
  dark = false,
  className = "",
}) {
  return (
    <StoreButton
      href="/"
      dark={dark}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${className}`.trim()}
    >
      {t(translationKey)}
    </StoreButton>
  );
}