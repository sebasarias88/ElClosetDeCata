import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Toaster } from "@/components/ui/Toast";
import { ConfirmHost } from "@/components/ui/Confirm";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

// Self-hosted fonts: faster first paint and no request to Google at runtime.
const cormorant = localFont({
  variable: "--font-cormorant",
  display: "swap",
  src: [
    { path: "./fonts/cormorant-garamond-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/cormorant-garamond-latin-400-italic.woff2", weight: "400", style: "italic" },
    { path: "./fonts/cormorant-garamond-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/cormorant-garamond-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
});
const jost = localFont({
  variable: "--font-jost",
  display: "swap",
  src: [
    { path: "./fonts/jost-latin-300-normal.woff2", weight: "300", style: "normal" },
    { path: "./fonts/jost-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/jost-latin-500-normal.woff2", weight: "500", style: "normal" },
  ],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "El Closet de Cata · Tu clóset moderno", template: "%s · El Closet de Cata" },
  description: "Moda femenina y masculina en Armenia con envíos a toda Colombia. Vestidos, sets, denim, botas y más. Paga con Sistecrédito, tarjeta, transferencia o efectivo.",
  applicationName: SITE_NAME,
  keywords: ["boutique Armenia", "ropa de mujer", "ropa de hombre", "vestidos", "sets", "denim", "El Closet de Cata", "Quindío"],
  icons: { icon: "/images/brand/monogram.png", apple: "/images/brand/monogram.png" },
  openGraph: {
    title: "El Closet de Cata · Tu clóset moderno",
    description: "Perfección y exclusividad para tu clóset moderno. Envíos a toda Colombia.",
    siteName: SITE_NAME,
    locale: "es_CO",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "El Closet de Cata · Tu clóset moderno",
    description: "Perfección y exclusividad para tu clóset moderno. Envíos a toda Colombia.",
  },
};

export const viewport: Viewport = { themeColor: "#f6f2ec", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${cormorant.variable} ${jost.variable} antialiased`}>
      <body className="min-h-dvh">
        {children}
        <Toaster />
        <ConfirmHost />
      </body>
    </html>
  );
}
