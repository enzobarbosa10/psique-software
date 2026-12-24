import type { Metadata, Viewport } from "next";
import { Gabarito, Hanken_Grotesk } from "next/font/google";
import { SITE, SITE_URL } from "@/config/site";
import "./globals.css";

// Fontes baixadas e servidas pelo próprio Next (sem chamar o Google no navegador).
// Gabarito é brasileira e faz os títulos; Hanken Grotesk faz o texto corrido.
const gabarito = Gabarito({ variable: "--font-gabarito", subsets: ["latin"], display: "swap" });
const hanken = Hanken_Grotesk({ variable: "--font-hanken", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE.name} | ${SITE.tagline}`,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  openGraph: { type: "website", locale: "pt_BR", siteName: SITE.name },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#f4f8f5",
  // Libera as medidas env(safe-area-inset-*), usadas para fugir do entalhe e da barra do iPhone
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" data-scroll-behavior="smooth" className={`${gabarito.variable} ${hanken.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
