import type { Metadata } from "next";
import { Geist, Geist_Mono, Playfair_Display } from "next/font/google";
import SmoothScroll from "@/components/SmoothScroll";
import Scene3D from "@/components/scene3d/Scene3D";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Kortex Recover | AI Invoice Recovery for Contractors & Medical Practices",
  description:
    "Kortex Recover uses AI to follow up on overdue invoices automatically, helping contractors and medical practices get paid faster without the awkward calls.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${playfair.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {/* First in DOM so every later, opaquely-backed section paints over
            it; visible only through sections that don't cover it. */}
        <Scene3D />
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
