import type { Metadata, Viewport } from "next";
import { Figtree, Source_Serif_4 } from "next/font/google";
import type { ReactNode } from "react";
import { SITE_TEXT } from "../lib/site-text";
import { readPreferences } from "../server/read-preferences";
import "./globals.css";

const serif = Source_Serif_4({ subsets: ["latin"], axes: ["opsz"], variable: "--font-serif" });
const sans = Figtree({ subsets: ["latin"], variable: "--font-sans" });

const title = "Verse Compass";
const LOCALES = { en: "en_US", pt: "pt_BR", es: "es_MX" };

export async function generateMetadata(): Promise<Metadata> {
  const { language } = await readPreferences();
  const { description } = SITE_TEXT[language];
  return {
    title,
    description,
    // What chat apps and social networks show when someone shares the link.
    openGraph: { title, description, type: "website", siteName: title, locale: LOCALES[language] },
  };
}

export const viewport: Viewport = { themeColor: "#081a2c" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { language, theme } = await readPreferences();
  return (
    <html lang={language} data-theme={theme} className={`${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
