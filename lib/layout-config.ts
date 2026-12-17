import type { Viewport } from "next";

export const siteDescription =
  "Message volume, marketing vs utility split and month-wise collections for NRT Doctors WhatsApp Business accounts.";

export const siteViewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5faf7" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1715" },
  ],
};

export const themeInitScript = `
  (function () {
    try {
      document.documentElement.classList.add('js');
      var stored = localStorage.getItem('waba-theme');
      var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (stored === 'dark' || (!stored && prefersDark)) {
        document.documentElement.classList.add('dark');
      }
    } catch (e) {}
  })();
`;
