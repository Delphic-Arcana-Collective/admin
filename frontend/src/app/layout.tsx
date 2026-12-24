import type { Metadata } from "next";
import { IBM_Plex_Mono, JetBrains_Mono, Public_Sans } from "next/font/google";
import "./globals.css";
import { ToastBridge } from "@/components/Toast";
import RootLayout from "@/components/RootLayout";
import { I18nProvider } from "@/i18n";

const ibmPlexMono = IBM_Plex_Mono({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-ibm-plex-mono",
});

const publicSans = Public_Sans({
  subsets: ["latin"],
  variable: "--font-public-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "Delphic Admin",
  description: "Delphic Admin Panel",
};

export default function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      className={`${ibmPlexMono.variable} ${publicSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className={`h-full ${ibmPlexMono.className}`}>
        <I18nProvider>
          <ToastBridge>
            <RootLayout>{children}</RootLayout>
          </ToastBridge>
        </I18nProvider>
      </body>
    </html>
  );
}