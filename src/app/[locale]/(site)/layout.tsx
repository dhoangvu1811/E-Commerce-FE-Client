"use client";
import { Analytics } from "@vercel/analytics/next"

import { Be_Vietnam_Pro } from "next/font/google";
import { useLocale } from "next-intl";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

import "@/app/css/style.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

import { ModalProvider } from "@/app/context/QuickViewModalContext";
import { CartModalProvider } from "@/app/context/CartSidebarModalContext";
import { ReduxProvider } from "@/redux/provider";
import QuickViewModal from "@/components/Common/QuickViewModal";
import CartSidebarModal from "@/components/Common/CartSidebarModal";
import { PreviewSliderProvider } from "@/app/context/PreviewSliderContext";
import PreviewSliderModal from "@/components/Common/PreviewSlider";

import ScrollToTop from "@/components/Common/ScrollToTop";
import ProductChatWidget from "@/components/Common/ProductChatWidget";
import { ToastProvider } from "@/components/providers/ToastProvider";
import CartHydration from "@/components/providers/CartHydration";
import { SocketProvider } from "@/components/providers/SocketProvider";

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = useLocale();

  return (
    <html lang={locale} suppressHydrationWarning={true} className={`${beVietnamPro.variable}`}>
      <body>
        <>
          <ReduxProvider>
            <CartHydration />
            <SocketProvider>
              <CartModalProvider>
                <ModalProvider>
                  <PreviewSliderProvider>
                    <Header />
                    {children}

                    <QuickViewModal />
                    <CartSidebarModal />
                    <PreviewSliderModal />
                  </PreviewSliderProvider>
                </ModalProvider>
              </CartModalProvider>
            </SocketProvider>
          </ReduxProvider>
          <ScrollToTop />
          <Footer />
          <ToastProvider />
          <ProductChatWidget />
          <Analytics />
        </>
      </body>
    </html>
  );
}
