import "@/styles/globals.css";

import { AuthProvider } from "@/context/AuthContext";
import { StoreProvider } from "@/context/StoreContext";
import { ThemeProvider } from "@/theme/ThemeProvider";
import { I18nProvider } from "@/i18n";
import { ToastProvider } from "@/context/ToastContext";
import PremiumToast from "@/components/common/PremiumToast";

export default function App({ Component, pageProps }) {
  return (
    <I18nProvider>
      <StoreProvider>
        <ThemeProvider>
          <AuthProvider>
            <ToastProvider>
              <Component {...pageProps} />
              <PremiumToast />
            </ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </StoreProvider>
    </I18nProvider>
  );
}