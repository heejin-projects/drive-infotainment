import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AURA DRIVE · 차량용 인포테인먼트",
  description: "당신의 여정에 집중하는 지도, 내비게이션, 날씨 대시보드.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="antialiased">{children}</body>
    </html>
  );
}
