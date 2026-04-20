import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SolanaProviders } from "@/components/SolanaProviders";
import { DevnetBanner } from "@/components/DevnetBanner";
import { AppNav } from "@/components/AppNav";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "OWT / vesting console",
  description: "OceanWealth OWT + vesting devnet lab (read + transactions)",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen bg-neutral-950 text-neutral-100`}
      >
        <DevnetBanner />
        <SolanaProviders>
          <AppNav />
          <main className="max-w-5xl mx-auto px-4 py-8">{children}</main>
        </SolanaProviders>
      </body>
    </html>
  );
}
