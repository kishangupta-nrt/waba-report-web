import type { Metadata } from "next";
import { siteDescription, siteViewport, themeInitScript } from "@/lib/layout-config";
import "./globals.css";

export const metadata: Metadata = {
  title: "NRT Doctors · WABA Billing Report",
  description: siteDescription,
};

export const viewport = siteViewport;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
