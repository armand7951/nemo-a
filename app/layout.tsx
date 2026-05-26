import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NemoClaw — AI Workforce System",
  description: "AI-native business operations platform powered by Nemotron",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-TW" className="h-full antialiased">
      <body className="h-full bg-zinc-950 text-white">{children}</body>
    </html>
  );
}
