import type { Metadata, Viewport } from "next";
import { Alegreya, Alegreya_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const serif = Alegreya({ subsets: ["latin"], variable: "--font-serif" });
const sans = Alegreya_Sans({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-sans" });

const title = "Verse Compass";
const description = "Say what you are going through and find real Bible verses that speak to it.";

export const metadata: Metadata = {
  title,
  description,
  // What chat apps and social networks show when someone shares the link.
  openGraph: { title, description, type: "website", siteName: title, locale: "en_US" },
};

export const viewport: Viewport = { themeColor: "#cfe5ef" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
