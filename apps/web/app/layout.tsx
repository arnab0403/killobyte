import type { Metadata } from "next";
import { Geist_Mono, Manrope } from "next/font/google";
import { VisitorTracker } from "@/components/visitor-tracker";
import "./shadcn.css";
import "../components/ui/control-polish.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Killobyte — Private Google Drive Image Compactor",
  description:
    "Choose Google Drive images to optimize, keep the originals, and track the size saved in smaller copies.",
};

// Applies the shared fonts, global design system, and shadcn compatibility styles to every route.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col"><VisitorTracker />{children}</body>
    </html>
  );
}
