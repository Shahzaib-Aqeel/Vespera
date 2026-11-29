import type { Metadata } from "next";
import { Geist } from "next/font/google";
import PwaRegister from "@/components/PwaRegister";
import GlassPointerEffects from "@/components/GlassPointerEffects";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Vespera — Your watch journal",
  description: "A personal movie and series tracker.",
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={geistSans.variable}>
      <body>{children}<PwaRegister /><GlassPointerEffects /></body>
    </html>
  );
}
