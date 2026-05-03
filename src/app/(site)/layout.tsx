"use client";
import { Analytics } from "@vercel/analytics/next"

import { Be_Vietnam_Pro } from "next/font/google";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

import "../css/style.css";
import Header from "../../components/Header";
import Footer from "../../components/Footer";

import { ModalProvider } from "../context/QuickViewModalContext";
import { CartModalProvider } from "../context/CartSidebarModalContext";
import { ReduxProvider } from "@/redux/provider";
import QuickViewModal from "@/components/Common/QuickViewModal";
import CartSidebarModal from "@/components/Common/CartSidebarModal";
import { PreviewSliderProvider } from "../context/PreviewSliderContext";
import PreviewSliderModal from "@/components/Common/PreviewSlider";

import ScrollToTop from "@/components/Common/ScrollToTop";
import ProductChatWidget from "@/components/Common/ProductChatWidget";
import { ToastProvider } from "@/components/providers/ToastProvider";
import CartHydration from "@/components/providers/CartHydration";
import { SocketProvider } from "@/components/providers/SocketProvider";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning={true} className={`${beVietnamPro.variable}`}>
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
