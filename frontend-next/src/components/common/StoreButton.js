import Link from "next/link";
import { useTheme } from "@/theme/ThemeProvider";

export default function StoreButton({
  children, href, type="button", disabled=false, onClick,
  dark=false, variant="default", theme: themeOverride, className="", ...props
}) {
  const { theme: contextTheme }=useTheme();
  const theme = themeOverride || contextTheme;
  const style=theme?.components?.buttonStyle||"solid";
  const radius=theme?.components?.buttonRadius||theme?.shape?.radius||"14px";
  const buttonSize=theme?.components?.buttonSize||"normal";
  const primary=theme?.colors?.primary||"#171717";
  const hover=theme?.colors?.primaryHover||"#000000";
  const danger=theme?.colors?.danger||"#dc2626";

  const common={
    className:`kolchi-store-button ${className}`.trim(),
    style:{
      "--store-button-radius":radius,
      "--store-button-primary":primary,
      "--store-button-hover":hover,
      "--store-button-danger":danger,
      "--store-button-surface":theme?.colors?.surface||"#ffffff",
      "--store-button-border":theme?.colors?.border||"#ded9d0",
    },
    "data-button-style":style,
    "data-button-size":buttonSize,
    "data-dark":dark?"true":"false",
    "data-variant":variant,
    ...props,
  };

  if(href)return <Link href={href} aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : undefined} onClick={disabled ? (e) => e.preventDefault() : onClick} {...common}>{children}</Link>;

  return <button type={type} disabled={disabled} onClick={onClick} {...common}>{children}</button>;
}