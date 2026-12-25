import type { Metadata } from "next";
import { Anton, Archivo } from "next/font/google";
import type { ReactNode } from "react";
import { LangProvider } from "@/components/LangProvider";
import { VisitCounter } from "@/components/VisitCounter";
import { SITE_URL } from "@/lib/config";
import { getLang, getT } from "@/lib/i18n/server";
import "./globals.css";

// next/font descarga las fuentes en el build y las sirve desde nuestro dominio.
const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-anton" });
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: "AoE2 Overlay", template: "%s · AoE2 Overlay" },
    description: t.meta.description,
    icons: { icon: "/logo.svg" },
    // La imagen sale de app/opengraph-image.tsx.
    openGraph: {
      type: "website",
      siteName: "AoE2 Overlay",
      locale: t.meta.ogLocale,
      description: t.meta.description,
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang} className={`${anton.variable} ${archivo.variable}`}>
      <body className="min-h-screen">
        <LangProvider lang={lang}>
          <VisitCounter />
          {children}
        </LangProvider>
      </body>
    </html>
  );
}
