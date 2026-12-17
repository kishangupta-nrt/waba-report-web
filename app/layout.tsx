import type { Metadata } from "next";
import Script from "next/script";
import { siteDescription, siteViewport, themeInitScript } from "@/lib/layout-config";
import "./globals.css";

export const metadata: Metadata = {
  title: "NRT Doctors — WABA Billing Dashboard",
  description: siteDescription,
};

export const viewport = siteViewport;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {process.env.NODE_ENV === "development" && (
          <Script
            src="https://unpkg.com/react-scan/dist/auto.global.js"
            strategy="afterInteractive"
            crossOrigin="anonymous"
          />
        )}

        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
