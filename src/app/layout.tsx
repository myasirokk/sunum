import type { Metadata, Viewport } from "next";
import "./globals.css";
import PwaRegistration from "@/components/PwaRegistration";

export const metadata: Metadata = {
  title: "AI Presentation Studio",
  applicationName: "AI Presentation Studio",
  description: "Türkçe komutlarla sunum oluşturun, düzenleyin ve paylaşın.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icons/studio-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/studio-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: {
      url: "/icons/apple-touch-icon.png",
      sizes: "180x180",
      type: "image/png",
    },
  },
  appleWebApp: { capable: true, title: "AI Studio", statusBarStyle: "default" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#4f39f6",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>
        {children}
        <PwaRegistration />
      </body>
    </html>
  );
}
