import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { I18nProvider } from "@/lib/i18n/context";
import { ServerLocaleSync } from "@/lib/i18n/ServerLocaleSync";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "SpaceKarsa — AI Study Canvas",
    template: "%s — SpaceKarsa",
  },
  description:
    "Collaborative AI study canvas for university students — notes, group tasks, and course materials in one infinite workspace.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <I18nProvider>
          <Suspense fallback={null}>
            <ServerLocaleSync />
          </Suspense>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
