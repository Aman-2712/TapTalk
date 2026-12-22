import type { Metadata, Viewport } from "next";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "@fontsource/nunito/500.css";
import "@fontsource/nunito/600.css";
import "@fontsource/nunito/700.css";
import "@fontsource/nunito/800.css";
import "@fontsource/nunito/900.css";
import "@fontsource/fredoka/600.css";
import "@fontsource/fredoka/700.css";
import "./globals.css";
import { SwRegister } from "@/components/SwRegister";
import { SmoothScroll } from "@/components/SmoothScroll";

export const metadata: Metadata = {
  title: "TapTalk — Assistive Communication Platform",
  description:
    "Affordable, offline-first assistive communication (AAC) SaaS platform for speech and communication disabilities (PS-HEALTH-04).",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon-192.png",
    apple: "/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#061814",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-cloud text-pine antialiased">
        <SwRegister />
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
