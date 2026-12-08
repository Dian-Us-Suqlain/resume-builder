import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

// Downloaded at build time and served from this site: no requests to Google from visitors.
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Resume Builder: a polished CV in minutes, free and private",
    template: "%s · Resume Builder",
  },
  description:
    "Type your details, pick a template and download a clean, ATS-friendly PDF resume. Free, no sign-up, and your data never leaves your browser.",
  openGraph: { type: "website", siteName: "Resume Builder", images: ["/templates/modern.png"] },
};

export const viewport: Viewport = { themeColor: "#4f46e5" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-white text-slate-900">
        {children}
        {/* Only on Vercel, where the cookieless analytics endpoint exists. */}
        {process.env.VERCEL ? <Analytics /> : null}
      </body>
    </html>
  );
}
